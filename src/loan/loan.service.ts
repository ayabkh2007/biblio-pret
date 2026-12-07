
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

  // CREATION D'UN EMPRUNT : RM1 à RM6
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

  // RM7 : RETOUR D'UN LIVRE ET RESTAURATION DU STOCK
  async returnLoan(id: number) {
    return await this.dataSource.transaction(async (manager) => {
      const loanRepo = manager.getRepository(Loan);
      const bookRepo = manager.getRepository(Book);

      const loan = await loanRepo.findOne({
        where: { id },
        relations: {
          book: true,
          member: true,
        },
      });

      if (!loan) {
        throw new NotFoundException('Emprunt introuvable');
      }

      if (loan.returnedAt !== null) {
        throw new ConflictException('Ce livre est déjà retourné');
      }

      loan.returnedAt = new Date();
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
