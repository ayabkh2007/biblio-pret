
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Book } from './entities/book.entity.js';
import { Loan } from '../loan/entities/loan.entity.js';

import { BookService } from './book.service.js';
import { BookController } from './book.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Book, Loan])],
  controllers: [BookController],
  providers: [BookService],
})
export class BookModule {}
