
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Loan } from './entities/loan.entity.js';
import { Book } from '../book/entities/book.entity.js';
import { Member } from '../member/entities/member.entity.js';

import { LoanService } from './loan.service.js';
import { LoanController } from './loan.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Loan, Book, Member])],
  controllers: [LoanController],
  providers: [LoanService],
})
export class LoanModule {}
