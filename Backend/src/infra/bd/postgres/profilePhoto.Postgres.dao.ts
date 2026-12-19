import type { QueryResultRow } from 'pg';
import { connection } from '../../../util/connection';
import { decodeEditorImage } from '../../../application/dto/offerDTO/OfferEditorDTO';
import { ApplicationError } from '../../../application/errors/ApplicationError';
import { imageStorage } from '../../../service/imageStorage';

export class ProfilePhotoDAOPostgres {
    async save(userId: string, data: string | null, account: 'user' | 'admin' = 'user'): Promise<string | null> {
        const image = data === null ? null : decodeEditorImage(data);
        const db = await connection.connect();
        let createdId: string | null = null;
        let oldUrl: unknown = null;
        let profilePicture: string | null = null;
        try {
            await db.query('BEGIN');
            const select = account === 'admin'
                ? 'SELECT name, "profilePicture" FROM administrators WHERE id = $1 AND active FOR UPDATE'
                : 'SELECT "profilePicture" FROM users WHERE id = $1 FOR UPDATE';
            const { rows: users } = await db.query<QueryResultRow>(select, [userId]);
            if (!users.length) throw new ApplicationError('USER_NOT_FOUND', 'Usuário não encontrado');
            oldUrl = users[0].profilePicture;
            if (image) {
                const uploaded = await imageStorage.upload(image.buffer, 'profiles');
                createdId = uploaded.publicId;
                profilePicture = uploaded.imageUrl;
            }
            if (account === 'admin') {
                await db.query('UPDATE administrators SET "profilePicture" = $1 WHERE id = $2', [profilePicture, userId]);
                await db.query(`INSERT INTO moderation_history (actor_id,actor,action,reference,reason,justification)
                    VALUES ($1,$2,'Dados da equipe atualizados',$2,'Atualização cadastral',$3)`,
                    [userId, users[0].name, image ? 'Foto de perfil atualizada.' : 'Foto de perfil removida.']);
            } else {
                await db.query('UPDATE users SET "profilePicture" = $1 WHERE id = $2', [profilePicture, userId]);
            }
            await db.query('COMMIT');
        } catch (error) {
            await db.query('ROLLBACK').catch(() => {});
            if (createdId) await imageStorage.removeCreated([createdId]);
            throw error;
        } finally { db.release(); }
        await imageStorage.removeUnused([oldUrl]);
        return profilePicture;
    }
}
