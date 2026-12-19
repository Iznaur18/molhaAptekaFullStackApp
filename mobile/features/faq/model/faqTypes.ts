export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  href?: string;
};

export type FaqSection = {
  id: string;
  title: string;
  items: FaqItem[];
};
