
import {
  Injectable,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, DataSource } from 'typeorm';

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

    private dataSource: DataSource,
  ) {}

  // RM1 à RM6 : CREATION D'UN EMPRUNT
  async create(createLoanDto: CreateLoanDto) {
    return await this.dataSource.transaction(async (manager) => {
      const bookRepo = manager.getRepository(Book);
      const memberRepo = manager.getRepository(Member);
      const loanRepo = manager.getRepository(Loan);

      const book = await bookRepo.findOneBy({
        id: createLoanDto.bookId,
      });

      if (!book) {
        throw new NotFoundException('Livre introuvable');
      }

      if (book.availableCopies <= 0) {
        throw new ConflictException('Aucun exemplaire disponible');
      }

      const member = await memberRepo.findOneBy({
        id: createLoanDto.memberId,
      });

      if (!member) {
        throw new NotFoundException('Membre introuvable');
      }

      if (member.status === MemberStatus.SUSPENDED) {
        throw new ForbiddenException('Membre suspendu');
      }

      const activeLoans = await loanRepo.count({
        where: {
          member: { id: member.id },
          returnedAt: IsNull(),
        },
      });

      if (activeLoans >= 3) {
        throw new ConflictException('Maximum 3 emprunts en cours');
      }

      const existingLoan = await loanRepo.findOne({
        where: {
          member: { id: member.id },
          book: { id: book.id },
          returnedAt: IsNull(),
        },
      });

      if (existingLoan) {
        throw new ConflictException(
          'Ce livre est déjà emprunté par ce membre',
        );
      }

      // RM5 : date limite à 14 jours
      const borrowedAt = new Date();
      const dueDate = new Date(borrowedAt);
      dueDate.setDate(dueDate.getDate() + 14);

      // RM6 : diminution du stock
      book.availableCopies -= 1;
      await bookRepo.save(book);

      const loan = loanRepo.create({
        book,
        member,
        borrowedAt,
        dueDate,
        returnedAt: null,
        penalty: 0,
      });

      return await loanRepo.save(loan);
    });
  }

  // RM7, RM8, RM9 : RETOUR, PENALITE ET SUSPENSION
  async returnLoan(id: number) {
    return await this.dataSource.transaction(async (manager) => {
      const loanRepo = manager.getRepository(Loan);
      const bookRepo = manager.getRepository(Book);
      const memberRepo = manager.getRepository(Member);

      const loan = await loanRepo.findOne({
        where: { id },
        relations: { book: true, member: true },
      });

      if (!loan) {
        throw new NotFoundException('Emprunt introuvable');
      }

      if (loan.returnedAt !== null) {
        throw new ConflictException('Ce livre est déjà retourné');
      }

      const returnedAt = new Date();
      const dueDate = new Date(loan.dueDate);

      const returnedDay = Date.UTC(
        returnedAt.getFullYear(),
        returnedAt.getMonth(),
        returnedAt.getDate(),
      );

      const dueDay = Date.UTC(
        dueDate.getFullYear(),
        dueDate.getMonth(),
        dueDate.getDate(),
      );

      const lateDays = Math.max(
        0,
        Math.floor((returnedDay - dueDay) / 86400000),
      );

      // RM8 : 0,50 € par jour, maximum 10 €
      loan.penalty = Math.min(lateDays * 0.5, 10);

      // RM9 : suspension après plus de 7 jours de retard
      if (lateDays > 7) {
        loan.member.status = MemberStatus.SUSPENDED;
        await memberRepo.save(loan.member);
      }

      loan.returnedAt = returnedAt;
      loan.book.availableCopies += 1;

      await bookRepo.save(loan.book);

      return await loanRepo.save(loan);
    });
  }

  // LISTE DES EMPRUNTS
  async findAll() {
    return await this.loanRepository.find({
      relations: {
        book: true,
        member: true,
      },
    });
  }

  // RECHERCHER UN EMPRUNT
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
