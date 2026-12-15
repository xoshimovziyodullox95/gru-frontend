import plumber from '../../assets/svc/plumber.webp';
import electric from '../../assets/svc/electric.webp';
import ac from '../../assets/svc/ac.webp';
import appliances from '../../assets/svc/appliances.webp';
import paint from '../../assets/svc/paint.webp';
import clean from '../../assets/svc/clean.webp';
import moving from '../../assets/svc/moving.webp';
import furniture from '../../assets/svc/furniture.webp';
import lock from '../../assets/svc/lock.webp';
import computer from '../../assets/svc/computer.webp';
import worker from '../../assets/svc/worker.webp';

// 3D rasmi bor xizmat kategoriyalari (slug -> rasm)
export const SERVICE_ICONS = {
  santexnik: plumber, elektrik: electric, konditsioner: ac, 'maishiy-texnika': appliances,
  'tamirlash-remont': paint, molyarchi: paint, 'tozalash-klining': clean, 'yuk-tashish': moving,
  'mebel-montaj-va-tamirlash': furniture, 'qulf-ustasi': lock, elektronika: computer,
  'kunlik-ishchi-mardikor': worker,
};
export const POPULAR_SERVICES = ['santexnik', 'elektrik', 'konditsioner', 'maishiy-texnika', 'kunlik-ishchi-mardikor', 'tamirlash-remont', 'tozalash-klining', 'yuk-tashish', 'mebel-montaj-va-tamirlash', 'qulf-ustasi', 'elektronika'];
