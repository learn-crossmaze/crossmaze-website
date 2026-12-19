// A centre's admissions poster (src/share/centre.ts): /share/centres/<branch slug>.png, for "Share this centre"
// on the branch's page. Made when the site is built, so it follows the centre's details and batches.
import type { APIRoute, GetStaticPaths } from 'astro';
import { branches, type Branch } from '../../../data/branches';
import { centrePoster } from '../../../share/centre';
import { draw } from '../../../share/picture';

export const getStaticPaths: GetStaticPaths = () => branches.map((branch) => ({ params: { image: `${branch.slug}.png` }, props: { branch } }));

export const GET: APIRoute = async ({ props }) => {
  const png = await draw(await centrePoster((props as { branch: Branch }).branch));
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
