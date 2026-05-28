import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class QueryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  query!: string;
}
