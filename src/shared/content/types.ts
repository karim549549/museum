export interface Work {
  slug: string;
  title: string;
  image: string;
  w: number;
  h: number;
  description: string;
  link: string;
}

export interface Content {
  title: string;
  subtitle: string;
  works: Work[];
}
