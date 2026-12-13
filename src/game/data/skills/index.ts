import { SKILLS_APRENDIZ } from './aprendiz';
import { SKILLS_ARCANISTA } from './arcanista';
import { SKILLS_BATEDOR } from './batedor';
import { SKILLS_CLERIGO } from './clerigo';
import { SKILLS_ESPADACHIM } from './espadachim';
import { SKILLS_MERCADOR } from './mercador';
import { SKILLS_TRAPACEIRO } from './trapaceiro';
import { CAMINHO, COR_ELEMENTO, type SkillDef } from './types';

export { CAMINHO, COR_ELEMENTO };
export type { Elemento, SkillDef, SkillPos, TipoSkill } from './types';

export const SKILLS: SkillDef[] = [
  ...SKILLS_APRENDIZ,
  ...SKILLS_ESPADACHIM,
  ...SKILLS_ARCANISTA,
  ...SKILLS_BATEDOR,
  ...SKILLS_TRAPACEIRO,
  ...SKILLS_CLERIGO,
  ...SKILLS_MERCADOR,
];

function classesAnterioresNoCaminho(classeId: string): Set<string> {
  const validas = new Set<string>([classeId, 'aprendiz']);
  for (const [prim, info] of Object.entries(CAMINHO)) {
    if (classeId === prim) return validas;
    if (info.segunda.includes(classeId)) {
      validas.add(prim);
      return validas;
    }
    for (const [seg, trans] of Object.entries(info.transcendida)) {
      if (classeId === trans) {
        validas.add(prim);
        validas.add(seg);
        return validas;
      }
    }
  }
  return validas;
}

function validarArvoreSkills(): void {
  const porId = new Map<string, SkillDef>();
  const posPorClasse = new Map<string, Set<string>>();

  for (const sk of SKILLS) {
    porId.set(sk.id, sk);
    if (sk.pos.col < 0 || sk.pos.col > 6 || sk.pos.lin < 0 || sk.pos.lin > 4) {
      console.error(
        `[Skills] Posição fora da grade 7x5 em "${sk.id}" (${sk.classe}): (${sk.pos.col}, ${sk.pos.lin})`
      );
    }
    const setPos = posPorClasse.get(sk.classe) ?? new Set<string>();
    const chave = `${sk.pos.col},${sk.pos.lin}`;
    if (setPos.has(chave)) {
      console.error(
        `[Skills] Posição repetida na classe "${sk.classe}": (${chave}) em "${sk.id}"`
      );
    }
    setPos.add(chave);
    posPorClasse.set(sk.classe, setPos);
  }

  for (const sk of SKILLS) {
    const permitidas = classesAnterioresNoCaminho(sk.classe);
    for (const req of sk.requisitos ?? []) {
      const alvo = porId.get(req.id);
      if (!alvo) {
        console.error(
          `[Skills] Requisito inexistente "${req.id}" na skill "${sk.id}"`
        );
      } else if (!permitidas.has(alvo.classe)) {
        console.error(
          `[Skills] Requisito "${req.id}" (classe ${alvo.classe}) inválido para "${sk.id}" (classe ${sk.classe})`
        );
      }
    }
  }
}

if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) {
  validarArvoreSkills();
}
