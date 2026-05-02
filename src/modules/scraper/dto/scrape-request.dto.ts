import { IsNotEmpty, IsUrl } from 'class-validator';

export class ScrapeRequestDto {
  @IsNotEmpty()
  @IsUrl()
  url: string;
}
