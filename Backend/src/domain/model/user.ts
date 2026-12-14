import { randomUUID } from 'node:crypto';

export enum UserType {
    PRODUCER = 'PRODUCER',
    BUYER = 'BUYER'
}

export type propsUser = {
    id: string;
    name: string;
    email: string;
    password: string;
    userType: UserType;
    cpf_cnpj: string;
    location: string | null;
    phone: string | null;
    description: string | null;
    businessHours: string | null;
    createdAt: Date;
    accountStatus?: string;
    profilePicture?: string | null;
}

export class User {
    constructor(private props: propsUser) {}

    public static construct({ name, email, password, userType, cpf_cnpj, location, phone }:
        Pick<propsUser, 'name' | 'email' | 'password' | 'userType' | 'cpf_cnpj'> & Partial<Pick<propsUser, 'location' | 'phone'>>): User {

        if (!name || !email || !password || !userType || !cpf_cnpj) {
            throw new Error('All required fields must be provided');
        }

        if (!Object.values(UserType).includes(userType)) {
            throw new Error('Invalid user type');
        }

        return new User({
            id: randomUUID(),
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            userType,
            cpf_cnpj,
            location: location?.trim() || null,
            phone: phone?.trim() || null,
            description: null,
            businessHours: null,
            createdAt: new Date()
        });
    }

    public static reconstruct(props: propsUser): User {
        return new User(props);
    }

    get accountStatus() { return this.props.accountStatus ?? 'ACTIVE'; }

    get id() {
        return this.props.id;
    }

    get name() {
        return this.props.name;
    }

    get email() {
        return this.props.email;
    }

    get password() {
        return this.props.password;
    }

    get userType() {
        return this.props.userType;
    }

    get cpf_cnpj() {
        return this.props.cpf_cnpj;
    }

    get location() {
        return this.props.location;
    }

    get phone() {
        return this.props.phone;
    }

    get description(): string | null {
        return this.props.description ?? null;
    }

    get businessHours(): string | null {
        return this.props.businessHours ?? null;
    }

    get profilePicture(): string | null { return this.props.profilePicture ?? null; }

    get createdAt() {
        return this.props.createdAt;
    }
}
