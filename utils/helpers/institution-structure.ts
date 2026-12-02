import { CategoryRecomendationsEnum } from '~/interfaces/recomendations/recomendations.interface'
import type { IInstitute } from '~/interfaces/institute/institute.interface'

const school = {
  kind: 'school',
  life: 'Vida universitaria',
  balance: 'Equilibrio entre vida personal y estudios',
  member: 'Alumno',
  members: 'Alumnos',
  site: 'Campus',
  department: 'Facultad',
  role: 'Carrera',
  roles: 'Carreras',
  affiliation: 'Datos académicos',
}
const company = {
  kind: 'company',
  life: 'Vida laboral',
  balance: 'Equilibrio entre vida personal y trabajo',
  member: 'Empleado',
  members: 'Empleados',
  site: 'Sede',
  department: 'Área',
  role: 'Puesto',
  roles: 'Puestos',
  affiliation: 'Datos laborales',
}
const neutral = {
  kind: 'neutral',
  member: 'Usuario',
  members: 'Usuarios',
  site: 'Ubicación',
  department: 'Unidad',
  role: 'Función',
  roles: 'Funciones',
  affiliation: 'Datos institucionales',
  life: 'Vida cotidiana',
  balance: 'Equilibrio en la vida diaria',
}
export function institutionTerms(
  institution?: Pick<IInstitute, 'institutionType'> | null,
) {
  if (!institution) return neutral
  return institution.institutionType === 'company' ? company : school
}

export function memberNoun(
  terms: ReturnType<typeof institutionTerms>,
  count: number,
) {
  return (count === 1 ? terms.member : terms.members).toLowerCase()
}

export function recommendationCategoryLabel(
  category: string | undefined,
  terms: ReturnType<typeof institutionTerms>,
  dimensionId?: string | null,
) {
  if (dimensionId) return category
  return category ===
    CategoryRecomendationsEnum.PERSONAL_LIFE_AND_STUDIES_BALANCE
    ? terms.balance
    : category
}

export function availableCampuses(institute?: IInstitute | null) {
  return (institute?.campuses ?? []).filter(
    (campus) =>
      campus.active !== false &&
      campus.departments?.some((department) => department.careers?.length),
  )
}
