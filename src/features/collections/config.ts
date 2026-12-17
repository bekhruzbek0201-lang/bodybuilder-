import type { LucideIcon } from "lucide-react";
import { BookMarked, Flag, Lightbulb, Lock, ScrollText, Sparkles, Trophy, Users } from "lucide-react";
import type { CollectionKind } from "@/lib/life/types";

export interface CollectionConfig {
  kind: CollectionKind;
  title: string;
  intro: string;
  icon: LucideIcon;
  itemLabel: string;
  titleLabel: string;
  noteLabel: string;
  statuses: string[];
  doneStatus?: string;
  dateLabel?: string;
  secret?: boolean;
  emptyTitle: string;
  emptyText: string;
}

export const COLLECTIONS: Record<CollectionKind, CollectionConfig> = {
  bucket: {
    kind: "bucket",
    title: "Orzular",
    intro: "15 yil ichida albatta qilmoqchi bo'lgan narsalaring.",
    icon: Flag,
    itemLabel: "Orzu",
    titleLabel: "Orzu",
    noteLabel: "Nega muhim? Qanday erishaman?",
    statuses: ["Orzu", "Jarayonda", "Amalga oshdi"],
    doneStatus: "Amalga oshdi",
    dateLabel: "Qachongacha",
    emptyTitle: "Orzular ro'yxati bo'sh",
    emptyText: "Bitta katta orzudan boshla: sayohat, kasb, uy, sport.",
  },
  books: {
    kind: "books",
    title: "Kitoblar",
    intro: "O'qilgan va o'qiladigan kitoblar, eng yaxshi fikrlar bilan.",
    icon: BookMarked,
    itemLabel: "Kitob",
    titleLabel: "Kitob nomi va muallif",
    noteLabel: "Asosiy fikr, iqtibos",
    statuses: ["O'qiladi", "O'qilmoqda", "O'qildi"],
    doneStatus: "O'qildi",
    dateLabel: "Tugatilgan sana",
    emptyTitle: "Kitob javoni bo'sh",
    emptyText: "Hozir o'qiyotgan kitobingni qo'sh.",
  },
  ideas: {
    kind: "ideas",
    title: "G'oyalar",
    intro: "Xom g'oyalar uchun tinch joy. Yo'qolib ketmasin.",
    icon: Lightbulb,
    itemLabel: "G'oya",
    titleLabel: "G'oya",
    noteLabel: "Tafsilot",
    statuses: ["Xom", "Ishlanmoqda", "Amalga oshdi", "Arxiv"],
    doneStatus: "Amalga oshdi",
    emptyTitle: "G'oyalar hali yo'q",
    emptyText: "Miyangga kelgan birinchi g'oyani yoz — baholama.",
  },
  achievements: {
    kind: "achievements",
    title: "Yutuqlar",
    intro: "Bosib o'tilgan cho'qqilar. Qiyin kunlarda o'qib qo'y.",
    icon: Trophy,
    itemLabel: "Yutuq",
    titleLabel: "Nimaga erishding?",
    noteLabel: "Qanday erishding, kim yordam berdi?",
    statuses: ["Katta", "O'rta", "Kichik"],
    dateLabel: "Sana",
    emptyTitle: "Yutuqlar shu yerda saqlanadi",
    emptyText: "Kichik bo'lsa ham — birinchi yutug'ingni yoz.",
  },
  people: {
    kind: "people",
    title: "Odamlar",
    intro: "Yaqinlar, ustozlar va do'stlar haqida eslatmalar.",
    icon: Users,
    itemLabel: "Odam",
    titleLabel: "Ism",
    noteLabel: "Kim u, nima o'rgatdi, nimani eslash kerak",
    statuses: ["Oila", "Do'st", "Ustoz", "Hamkasb"],
    dateLabel: "Tug'ilgan kun",
    emptyTitle: "Odamlar ro'yxati bo'sh",
    emptyText: "Hayotingdagi eng muhim odamdan boshla.",
  },
  rules: {
    kind: "rules",
    title: "Qoidalar",
    intro: "O'zing uchun yozgan hayot qoidalari va tamoyillar.",
    icon: ScrollText,
    itemLabel: "Qoida",
    titleLabel: "Qoida",
    noteLabel: "Nega bu qoida?",
    statuses: ["Faol", "Arxiv"],
    emptyTitle: "Qoidalar hali yozilmagan",
    emptyText: "Masalan: \"Telefon ertalab 1 soatdan keyin\".",
  },
  portfolio: {
    kind: "portfolio",
    title: "Portfel",
    intro: "Loyihalar, ishlar va qurgan narsalaring.",
    icon: Sparkles,
    itemLabel: "Loyiha",
    titleLabel: "Loyiha nomi",
    noteLabel: "Nima qilding, natija, havola",
    statuses: ["G'oya", "Jarayonda", "Tayyor"],
    doneStatus: "Tayyor",
    dateLabel: "Sana",
    emptyTitle: "Portfel bo'sh",
    emptyText: "Birinchi loyihangni qo'sh.",
  },
  vault: {
    kind: "vault",
    title: "Seyf",
    intro: "Maxfiy yozuvlar. Ochish uchun bos. Sozlamalardan PIN qo'yishni unutma.",
    icon: Lock,
    itemLabel: "Yozuv",
    titleLabel: "Sarlavha",
    noteLabel: "Maxfiy matn",
    statuses: ["Maxfiy"],
    secret: true,
    emptyTitle: "Seyf bo'sh",
    emptyText: "Faqat o'zing biladigan narsalar uchun.",
  },
};
