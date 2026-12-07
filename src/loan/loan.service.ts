
import {
  Injectable,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';

import { Loan } from './entities/loan.entity.js';
import { Book } from '../book/entities/book.entity.js';
import { Member, MemberStatus } from '../member/entities/member.entity.js';

import { CreateLoanDto } from './dto/create-loan.dto.js';
import { UpdateLoanDto } from './dto/update-loan.dto.js';

@Injectable()
export class LoanService {
  constructor(
    @InjectRepository(Loan)
    private loanRepository: Repository<Loan>,

    @InjectRepository(Book)
    private bookRepository: Repository<Book>,

    @InjectRepository(Member)
    private memberRepository: Repository<Member>,
  ) {}

  async create(createLoanDto: CreateLoanDto) {
    const book = await this.bookRepository.findOneBy({
      id: createLoanDto.bookId,
    });

    if (!book) {
      throw new NotFoundException('Livre introuvable');
    }

    if (book.availableCopies <= 0) {
      throw new ConflictException('Aucun exemplaire disponible');
    }

    const member = await this.memberRepository.findOneBy({
      id: createLoanDto.memberId,
    });

    if (!member) {
      throw new NotFoundException('Membre introuvable');
    }

    if (member.status === MemberStatus.SUSPENDED) {
      throw new ForbiddenException('Membre suspendu');
    }

    const activeLoans = await this.loanRepository.count({
      where: {
        member: { id: member.id },
        returnedAt: IsNull(),
      },
    });

    if (activeLoans >= 3) {
      throw new ConflictException('Maximum 3 emprunts en cours');
    }

    const existingLoan = await this.loanRepository.findOne({
      where: {
        member: { id: member.id },
        book: { id: book.id },
        returnedAt: IsNull(),
      },
    });

    if (existingLoan) {
      throw new ConflictException('Ce livre est déjà emprunté par ce membre');
    }

    const borrowedAt = new Date();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);

    const loan = this.loanRepository.create();
    loan.book = book;
    loan.member = member;
    loan.borrowedAt = borrowedAt;
    loan.dueDate = dueDate;
    loan.returnedAt = null;
    loan.penalty = 0;

    return await this.loanRepository.save(loan);
  }

  async findAll() {
    return await this.loanRepository.find({
      relations: {
        book: true,
        member: true,
      },
    });
  }

  async findOne(id: number) {
    const loan = await this.loanRepository.findOne({
      where: { id },
      relations: {
        book: true,
        member: true,
      },
    });

    if (!loan) {
      throw new NotFoundException('Emprunt introuvable');
    }

    return loan;
  }

  update(id: number, updateLoanDto: UpdateLoanDto) {
    return 'Modification non disponible pour les emprunts';
  }

  remove(id: number) {
    return 'Suppression non disponible pour les emprunts';
  }
}
