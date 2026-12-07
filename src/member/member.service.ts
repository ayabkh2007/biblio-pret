
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';

import { Member } from './entities/member.entity.js';
import { Loan } from '../loan/entities/loan.entity.js';

import { CreateMemberDto } from './dto/create-member.dto.js';
import { UpdateMemberDto } from './dto/update-member.dto.js';

@Injectable()
export class MemberService {
  constructor(
    @InjectRepository(Member)
    private memberRepository: Repository<Member>,

    @InjectRepository(Loan)
    private loanRepository: Repository<Loan>,
  ) {}

  async create(createMemberDto: CreateMemberDto) {
    const member = this.memberRepository.create(createMemberDto);
    return await this.memberRepository.save(member);
  }

  async findAll() {
    return await this.memberRepository.find();
  }

  async findOne(id: number) {
    const member = await this.memberRepository.findOneBy({ id });

    if (!member) {
      throw new NotFoundException('Adhérent introuvable');
    }

    return member;
  }

  async update(id: number, updateMemberDto: UpdateMemberDto) {
    const member = await this.findOne(id);
    Object.assign(member, updateMemberDto);
    return await this.memberRepository.save(member);
  }

  async remove(id: number) {
    const member = await this.findOne(id);

    const activeLoan = await this.loanRepository.findOne({
      where: {
        member: { id },
        returnedAt: IsNull(),
      },
    });

    if (activeLoan) {
      throw new ConflictException(
        'Impossible de supprimer ce membre : emprunt en cours',
      );
    }

    return await this.memberRepository.remove(member);
  }
}
