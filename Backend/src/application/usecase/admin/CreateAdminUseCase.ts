import { Admin, AdminRole } from "../../../domain/model/admin";
import { AdminDAOInterface } from "../../../domain/interfaces/admin/AdminDAOInterface";
import { AdminCreateDTO } from "../../dto/adminDTO/AdminCreateDTO";
import { UseCase } from "../useCase";
import { PasswordCrypto } from "../../../service/passwordCrypto";
import { SearchByEmailAdmin } from "./SearchAdminByEmailUseCase";

export class CreateAdmin implements UseCase<AdminCreateDTO, null> {
    constructor(private readonly adminDAO: AdminDAOInterface) {}

    public async execute(input: AdminCreateDTO, actorId?: string): Promise<null> {
        const bootstrap = actorId === undefined;
        if (input.role !== (bootstrap ? AdminRole.SUPER_ADMIN : AdminRole.ADMIN)) {
            throw new Error('Função inválida para este cadastro.');
        }
        const justification = input.justification?.trim();
        if (!bootstrap && (!actorId || !justification)) throw new Error('Informe o responsável e a justificativa.');

        const email = input.email.trim().toLowerCase();
        if (await new SearchByEmailAdmin(this.adminDAO).execute(email)) throw new Error('Email already registered');

        const password = await PasswordCrypto.hashPassword(input.password);
        const admin = Admin.construct({ name: input.name.trim(), email, password, role: input.role });
        await this.adminDAO.register(admin, bootstrap ? undefined : { actorId, justification: justification! });
        return null;
    }
}
