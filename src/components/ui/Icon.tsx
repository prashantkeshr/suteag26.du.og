import {
  Activity, AppWindow, Barcode, Binary, Blend, Braces, Briefcase, Calculator, CalendarDays, Clock, CaseSensitive, Code, Combine, Crop, Dices,
  Eraser, Eye, ExternalLink, FileArchive, FileCode, FileImage, FileJson, FileMinus, FilePen, FileSearch, FileText, FileType, Film,
  Fingerprint, FlipHorizontal2, Folder, GitCompare, Globe, Hash, Image, Info, KeyRound, KeySquare, Landmark, LayoutGrid,
  LetterText, Link, Link2, ListChecks, ListFilter, ListOrdered, Lock, Minimize2, PackageOpen, Palette, PenTool, Percent, Pilcrow,
  Presentation, QrCode, Receipt, Regex, Repeat, Replace, RotateCw, Ruler, Scaling, ScanLine, ScanText, Scissors,
  ShieldCheck, Sheet, Sparkles, Stamp, StickyNote, Table, Timer, TrendingUp, Type, Volume2, FileSpreadsheet, Wrench, type LucideIcon,
} from 'lucide-react';

/**
 * Registry icons are referenced by name. Only icons listed here are bundled,
 * which keeps lucide tree-shaken.
 */
const ICONS: Record<string, LucideIcon> = {
  Activity, AppWindow, Barcode, Binary, Blend, Braces, Briefcase, Calculator, CalendarDays, Clock, CaseSensitive, Code, Combine, Crop, Dices,
  Eraser, Eye, ExternalLink, FileArchive, FileCode, FileImage, FileJson, FileMinus, FilePen, FileSearch, FileText, FileType, Film,
  Fingerprint, FlipHorizontal2, Folder, GitCompare, Globe, Hash, Image, Info, KeyRound, KeySquare, Landmark, LayoutGrid,
  LetterText, Link, Link2, ListChecks, ListFilter, ListOrdered, Lock, Minimize2, PackageOpen, Palette, PenTool, Percent, Pilcrow,
  Presentation, QrCode, Receipt, Regex, Repeat, Replace, RotateCw, Ruler, Scaling, ScanLine, ScanText, Scissors,
  ShieldCheck, Sheet, Sparkles, Stamp, StickyNote, Table, Timer, TrendingUp, Type, Volume2, FileSpreadsheet,
};

export const hasIcon = (name: string) => name in ICONS;

export function Icon({ name, size = 18, className, label }: { name: string; size?: number; className?: string; label?: string }) {
  const C = ICONS[name] ?? Wrench;
  return <C size={size} className={className} aria-hidden={label ? undefined : true} aria-label={label} strokeWidth={1.75} />;
}
