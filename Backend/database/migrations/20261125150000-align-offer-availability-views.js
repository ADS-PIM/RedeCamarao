'use strict';

const saoPauloDate = `(now() AT TIME ZONE 'America/Sao_Paulo')::date`;

function replaceViews(date, status, activeAccountCondition = '') {
  return `CREATE OR REPLACE VIEW admin_offer_list AS
    SELECT o.id, 'OF-' || upper(left(o.id,8)) AS code, o.title, o.description, o.type, o.location, o.price, o.weight,
        o."createdAt", u.name AS producer, u.id AS "accountId", u.account_status AS "accountStatus",
        coalesce(r.open,0)::int AS "openReports", coalesce(r.total,0)::int AS "totalReports",
        ${status} AS status
    FROM offers o JOIN users u ON u.id=o."userId"
    LEFT JOIN (SELECT offer_id, count(*) AS total, count(*) FILTER (WHERE status <> 'RESOLVED') AS open,
        bool_or(status='REVIEW') AS review FROM moderation_reports GROUP BY offer_id) r ON r.offer_id=o.id;

    CREATE OR REPLACE VIEW admin_account_list AS
    SELECT u.id, 'CT-' || upper(left(u.id,8)) AS code, u.name, u.email, trim(u."CPF_CNPJ") AS document,
        u.user_type AS profile, u.account_status AS status, u.verified, u.location, u.phone, u."createdAt",
        (SELECT count(*)::int FROM offers o WHERE o."userId"=u.id AND o.status='ATIVO'
            AND NOT o.admin_disabled ${activeAccountCondition}
            AND ${date} BETWEEN o.start_availability_date AND o.end_availability_date) AS "activeOffers"
    FROM users u;`;
}

module.exports = {
  async up(queryInterface) {
    const sql = replaceViews(saoPauloDate, `CASE WHEN o.admin_disabled OR u.account_status <> 'ACTIVE' THEN 'DISABLED'
        WHEN o.status IN ('ATIVO', 'PAUSADO', 'EXPIRADO') AND o.end_availability_date < ${saoPauloDate} THEN 'EXPIRADO'
        WHEN o.status = 'ATIVO' AND o.start_availability_date > ${saoPauloDate} THEN 'AGENDADO'
        WHEN r.review THEN 'REVIEW' ELSE o.status END`, `AND u.account_status = 'ACTIVE'`);
    await queryInterface.sequelize.transaction(transaction => queryInterface.sequelize.query(sql, { transaction }));
  },
  async down(queryInterface) {
    const sql = replaceViews('CURRENT_DATE', `CASE WHEN o.admin_disabled THEN 'DISABLED' WHEN r.review THEN 'REVIEW'
        WHEN o.status = 'ATIVO' AND o.end_availability_date < CURRENT_DATE THEN 'EXPIRADO' ELSE o.status END`);
    await queryInterface.sequelize.transaction(transaction => queryInterface.sequelize.query(sql, { transaction }));
  },
};
