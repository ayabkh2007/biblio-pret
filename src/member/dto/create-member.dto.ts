
import {
  IsString,
  IsNotEmpty,
  IsEmail,
  Length,
} from 'class-validator';

export class CreateMemberDto {
  @IsString()
  @IsNotEmpty()
  @Length(1, 100)
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @Length(1, 100)
  lastName: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;
}
