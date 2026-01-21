/**
 * Type declarations for parse-srt package
 * This package doesn't have official type definitions
 */
declare module 'parse-srt' {
  interface ParsedSubtitle {
    id: string;
    start: number;
    end: number;
    text: string;
  }

  function parseSRT(srtContent: string): ParsedSubtitle[];
  export = parseSRT;
}
