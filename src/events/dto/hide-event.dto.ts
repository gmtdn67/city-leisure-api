import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString, MinLength } from "class-validator";

export class HideEventDto {
    @ApiProperty({ example: "Нарушение правил площадки: несогласованная реклама"})
    @IsString()
    @IsNotEmpty()
    @MinLength(5)
    reason: string
}