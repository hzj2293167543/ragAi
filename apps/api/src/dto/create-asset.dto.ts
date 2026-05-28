import { IsArray, IsNotEmpty, IsString, MaxLength } from "class-validator";

export class CreateAssetDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @IsString()
  @IsNotEmpty()
  content!: string;

  @IsArray()
  @IsString({ each: true })
  tags!: string[];
}
