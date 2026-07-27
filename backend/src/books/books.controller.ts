import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { createImageUploadOptions } from '../uploads/upload.constants';
import { BooksService } from './books.service';
import { BookQueryDto } from './dto/book-query.dto';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import {
  BookResponse,
  DeleteBookResponse,
  PaginatedBooksResponse,
} from './types/book-response.type';

@Controller('books')
@UseGuards(JwtAuthGuard)
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Get()
  findAll(@Query() query: BookQueryDto): Promise<PaginatedBooksResponse> {
    return this.booksService.findAll(query);
  }

  @Get('popular')
  findPopular(): Promise<BookResponse[]> {
    return this.booksService.findPopular();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<BookResponse> {
    return this.booksService.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  create(@Body() dto: CreateBookDto): Promise<BookResponse> {
    return this.booksService.create(dto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBookDto,
  ): Promise<BookResponse> {
    return this.booksService.update(id, dto);
  }

  @Post(':id/cover')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @UseInterceptors(FileInterceptor('file', createImageUploadOptions('books')))
  updateCover(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<BookResponse> {
    if (!file) {
      throw new BadRequestException('กรุณาเลือกไฟล์รูปปก');
    }
    return this.booksService.updateCover(id, file);
  }

  @Delete(':id/cover')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  removeCover(@Param('id', ParseIntPipe) id: number): Promise<BookResponse> {
    return this.booksService.removeCover(id);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number): Promise<DeleteBookResponse> {
    return this.booksService.remove(id);
  }
}
