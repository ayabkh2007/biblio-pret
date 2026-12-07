
import {
  IsString,
  IsNotEmpty,
  IsISBN,
  Length,
  IsInt,
  Min,
} from 'class-validator';

export class CreateBookDto {
  @IsString()
  @IsNotEmpty()
  @Length(1, 150)
  title: string;

  @IsString()
  @IsNotEmpty()
  @Length(1, 100)
  author: string;

  @IsString()
  @IsISBN('13')
  isbn: string;

  @IsInt()
  @Min(1)
  totalCopies: number;
}
