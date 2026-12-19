'use strict';

module.exports = {
  async up(queryInterface) {
    const { sequelize } = queryInterface;
    await sequelize.transaction(async transaction => {
      const query = (sql, bind = []) => sequelize.query(sql, { transaction, bind });
      await query('LOCK TABLE administrators IN SHARE ROW EXCLUSIVE MODE');
      const [principals] = await query("SELECT id, active FROM administrators WHERE role = 'SUPER_ADMIN'");
      const selected = process.env.PRIMARY_ADMIN_ID?.trim();
      if (principals.length > 1 && !selected) {
        throw new Error('Há vários administradores. Defina PRIMARY_ADMIN_ID com o ID da conta principal antes de migrar.');
      }
      const principal = selected ? principals.find(row => row.id === selected) : principals[0];
      if ((selected || principals.length) && !principal?.active) {
        throw new Error('A conta principal precisa ser um administrador ativo.');
      }

      if (principals.length > 1) {
        // Preserve each account and its active status. Do not reuse its previous sessions.
        await query(`DELETE FROM refresh_tokens WHERE "adminId" IN (
            SELECT id FROM administrators WHERE role = 'SUPER_ADMIN' AND id <> $1
        )`, [principal.id]);
        await query(`WITH changed AS (
            UPDATE administrators SET role = 'ADMIN'
            WHERE role = 'SUPER_ADMIN' AND id <> $1 RETURNING id, name
        )
        INSERT INTO moderation_history (actor_id, actor, action, reference, reason, justification)
        SELECT 'system:single-principal-admin', 'Migração da equipe', 'Permissão alterada',
               name || ' (' || id || ')', 'Moderador', 'Definição de um único administrador principal.'
        FROM changed`, [principal.id]);
      }

      await sequelize.query(`
ALTER TABLE administrators ADD CONSTRAINT administrators_valid_role
    CHECK (role = 'ADMIN' OR (role = 'SUPER_ADMIN' AND active));
CREATE UNIQUE INDEX administrators_single_principal ON administrators (role) WHERE role = 'SUPER_ADMIN';

CREATE FUNCTION protect_admin_role() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.role = 'SUPER_ADMIN' THEN
            RAISE EXCEPTION 'O administrador principal não pode ser excluído.';
        END IF;
        RETURN OLD;
    END IF;
    IF NEW.role IS DISTINCT FROM OLD.role THEN
        RAISE EXCEPTION 'A função dos membros da equipe não pode ser alterada.';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER administrators_protect_role BEFORE UPDATE OF role OR DELETE ON administrators
    FOR EACH ROW EXECUTE FUNCTION protect_admin_role();
      `, { transaction });
    });
  },

  async down(queryInterface) {
    // Removing the constraints must never grant administrative privileges.
    await queryInterface.sequelize.transaction(transaction => queryInterface.sequelize.query(`
      DROP TRIGGER administrators_protect_role ON administrators;
      DROP FUNCTION protect_admin_role();
      DROP INDEX administrators_single_principal;
      ALTER TABLE administrators DROP CONSTRAINT administrators_valid_role;
    `, { transaction }));
  },
};
