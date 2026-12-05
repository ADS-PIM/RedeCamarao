import type { QueryResultRow } from 'pg';
import { OfferPhotoDAOInterface, OfferPhotoUpdateData } from '../../../domain/interfaces/offerPhoto/OfferPhotoDAOInterface';
import { OfferPhoto, propsOfferPhoto } from '../../../domain/model/offerPhoto';
import { connection } from '../../../util/connection';
import { imageStorage } from '../../../service/imageStorage';

export class OfferPhotoDAOPostgres implements OfferPhotoDAOInterface {
    public async create(photo: OfferPhoto, userId: string): Promise<boolean> {
        // Keep the offer unlocked for reads, but serialize photo writes with moderation.
        const result = await connection.query(
            `INSERT INTO "offerPhotos" (id, "offerId", "imageUrl", description)
            SELECT $1, offers.id, $2, $3 FROM offers
            WHERE offers.id = $4 AND offers."userId" = $5 AND NOT admin_disabled FOR SHARE`,
            [photo.id, photo.imageUrl, photo.description, photo.offerId, userId]
        );
        return (result.rowCount ?? 0) > 0;
    }

    public async searchByOfferId(offerId: string): Promise<OfferPhoto[]> {
        const { rows } = await connection.query<QueryResultRow & propsOfferPhoto>(
            'SELECT id, "offerId", "imageUrl", description FROM "offerPhotos" WHERE "offerId" = $1 ORDER BY id ASC',
            [offerId]
        );
        return rows.map(row => OfferPhoto.reconstruct(row));
    }

    public async searchById(id: string): Promise<OfferPhoto | null> {
        const { rows } = await connection.query<QueryResultRow & propsOfferPhoto>(
            'SELECT id, "offerId", "imageUrl", description FROM "offerPhotos" WHERE id = $1', [id]
        );
        return rows.length === 0 ? null : OfferPhoto.reconstruct(rows[0]);
    }

    public async update(id: string, offerId: string, userId: string, data: OfferPhotoUpdateData): Promise<boolean> {
        const fields: string[] = [];
        const values: string[] = [];
        for (const key of ['imageUrl', 'description'] as const) {
            const value = data[key];
            if (value === undefined) continue;
            fields.push(`"${key}" = $${values.length + 1}`);
            values.push(value);
        }
        if (fields.length === 0) return false;

        const result = await connection.query(
            `WITH editable_offer AS MATERIALIZED (
                SELECT id FROM offers WHERE id = $${values.length + 2}
                AND "userId" = $${values.length + 3} AND NOT admin_disabled FOR SHARE
            )
            UPDATE "offerPhotos" AS photo SET ${fields.join(', ')} FROM editable_offer, "offerPhotos" AS previous
            WHERE previous.id = photo.id AND editable_offer.id = photo."offerId"
                AND photo.id = $${values.length + 1} RETURNING previous."imageUrl"`,
            [...values, id, offerId, userId]
        );
        if (data.imageUrl !== undefined) await imageStorage.removeUnused((result.rows ?? []).map(row => row.imageUrl));
        return (result.rowCount ?? 0) > 0;
    }

    public async delete(id: string, offerId: string, userId: string): Promise<boolean> {
        const result = await connection.query(
            `WITH editable_offer AS MATERIALIZED (
                SELECT id FROM offers WHERE id = $2 AND "userId" = $3 AND NOT admin_disabled FOR SHARE
            )
            DELETE FROM "offerPhotos" AS photo USING editable_offer
            WHERE editable_offer.id = photo."offerId" AND photo.id = $1
            RETURNING photo."imageUrl"`,
            [id, offerId, userId]
        );
        await imageStorage.removeUnused((result.rows ?? []).map(row => row.imageUrl));
        return (result.rowCount ?? 0) > 0;
    }
}
