import { IsNotEmpty, IsString, IsEmail, IsOptional, Length, MaxLength } from 'class-validator';

export class AdminUpdateDTO {
    @IsOptional()
    @IsNotEmpty()
    @IsString()
    @MaxLength(255)
    name?: string;

    @IsOptional()
    @IsEmail()
    @MaxLength(320)
    email?: string;

    @IsOptional()
    @IsString()
    @Length(8, 72)
    password?: string;
}
