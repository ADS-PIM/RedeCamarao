import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import type { UserAuthRequest } from '../../../../../userAuthMiddleware';
import { parseOfferEditor } from '../../../../application/dto/offerDTO/OfferEditorDTO';
import { OfferEditorDAOPostgres } from '../../../bd/postgres/offerEditor.Postgres.dao';
import { applicationErrorResponse } from '../applicationErrorResponse';

export async function saveOfferEditor(req: UserAuthRequest, res: Response) {
    try {
        const creating = req.method === 'POST';
        const id = creating ? randomUUID() : req.params.id;
        if (typeof id !== 'string' || !/^[a-z0-9_-]{1,36}$/i.test(id)) return res.status(400).json({ error: 'ID inválido' });
        if (!req.user?.userId) return res.status(401).json({ error: 'Não autorizado' });
        const { offer, photos, sourceOfferId } = parseOfferEditor(req.body);
        if (!creating && sourceOfferId) return res.status(400).json({ error: 'Use o cadastro para duplicar uma oferta.' });
        const savedPhotos = await new OfferEditorDAOPostgres().save(id, req.user.userId, offer, photos, creating, sourceOfferId);
        return res.status(creating ? 201 : 200).json({ message: 'Oferta e fotos salvas com sucesso', id, photos: savedPhotos });
    } catch (error) {
        const response = applicationErrorResponse(error, res);
        if (response) return response;
        console.error('Erro ao salvar edição da oferta:', error);
        return res.status(500).json({ error: 'Não foi possível salvar a oferta. Tente novamente.' });
    }
}
