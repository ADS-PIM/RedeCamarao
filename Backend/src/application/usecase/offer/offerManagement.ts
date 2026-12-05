import type { Offer } from '../../../domain/model/offer';
import { ApplicationError } from '../../errors/ApplicationError';

export function assertCanManageOffer(offer: Pick<Offer, 'userId' | 'adminDisabled'>, userId: string): void {
    if (offer.userId !== userId) throw new ApplicationError('FORBIDDEN', 'Acesso negado');
    if (offer.adminDisabled) throw new ApplicationError('FORBIDDEN', 'Oferta desativada pela administração. Somente a administração pode gerenciá-la.');
}
