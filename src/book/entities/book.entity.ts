
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
export class Book {

  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 150 })
  title: string;

  @Column({ length: 100 })
  author: string;

  @Column({ unique: true, length: 13 })
  isbn: string;

  @Column()
  totalCopies: number;

  @Column()
  availableCopies: number;

}
