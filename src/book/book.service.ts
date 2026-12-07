
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';

import { Book } from './entities/book.entity.js';
import { Loan } from '../loan/entities/loan.entity.js';

import { CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';

@Injectable()
export class BookService {
  constructor(
    @InjectRepository(Book)
    private bookRepository: Repository<Book>,

    @InjectRepository(Loan)
    private loanRepository: Repository<Loan>,
  ) {}

  async create(createBookDto: CreateBookDto) {
    const book = this.bookRepository.create({
      ...createBookDto,
      availableCopies: createBookDto.totalCopies,
    });

    return await this.bookRepository.save(book);
  }

  async findAll() {
    return await this.bookRepository.find();
  }

  async findOne(id: number) {
    const book = await this.bookRepository.findOneBy({ id });

    if (!book) {
      throw new NotFoundException('Livre introuvable');
    }

    return book;
  }

  async update(id: number, updateBookDto: UpdateBookDto) {
    const book = await this.findOne(id);

    Object.assign(book, updateBookDto);

    return await this.bookRepository.save(book);
  }

  async remove(id: number) {
    const book = await this.findOne(id);

    const activeLoan = await this.loanRepository.findOne({
      where: {
        book: { id },
        returnedAt: IsNull(),
      },
    });

    if (activeLoan) {
      throw new ConflictException(
        'Impossible de supprimer ce livre : emprunt en cours',
      );
    }

    return await this.bookRepository.remove(book);
  }
}
