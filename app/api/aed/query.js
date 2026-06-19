import { query } from '@/app/lib/db';

const BASE_SELECT_COLS = `a.id, a.seq_no, a.location_name, a.manager_name,
  a.aed_affiliation AS manager_typecode,
  a.district_name,
  __TAMBON_EXPR__ AS tambon_name,
  a.quantity AS quantity_total,
  a.manager_phone,
  CAST(a.lat AS DOUBLE) AS lat, CAST(a.lon AS DOUBLE) AS lon,
  a.status AS is_active, a.created_at, a.updated_at`;

const SPATIAL_TAMBON_EXPR = `(
  SELECT t.tam_name
  FROM satun_tambon_polygon t
  WHERE a.lat IS NOT NULL
    AND a.lon IS NOT NULL
    AND ST_Contains(
      t.geometry,
      ST_SRID(POINT(CAST(a.lon AS DOUBLE), CAST(a.lat AS DOUBLE)), ST_SRID(t.geometry))
    )
  LIMIT 1
)`;

const DIRECT_TAMBON_EXPR = 'a.tambon_name';
const NULL_TAMBON_EXPR = 'NULL';
let cachedTambonExpression = null;

function selectColumns(tambonExpression) {
  return BASE_SELECT_COLS.replace('__TAMBON_EXPR__', tambonExpression);
}

function isSpatialDependencyError(error) {
  const code = error?.code || '';
  if (code === 'ER_NO_SUCH_TABLE' || code === 'ER_SP_DOES_NOT_EXIST') return true;

  const message = String(error?.sqlMessage || error?.message || '').toLowerCase();
  return (
    message.includes('satun_tambon_polygon')
    || message.includes('st_contains')
    || message.includes('st_srid')
    || message.includes('geometry')
  );
}

async function resolveTambonExpression() {
  if (cachedTambonExpression) return cachedTambonExpression;

  try {
    const rows = await query(
      `SELECT 1
       FROM information_schema.columns
       WHERE table_schema = DATABASE()
         AND table_name = 'aed'
         AND column_name = 'tambon_name'
       LIMIT 1`
    );
    cachedTambonExpression = rows.length > 0 ? DIRECT_TAMBON_EXPR : NULL_TAMBON_EXPR;
  } catch (error) {
    console.warn('Cannot inspect AED schema for tambon_name, using NULL fallback:', error);
    cachedTambonExpression = NULL_TAMBON_EXPR;
  }

  return cachedTambonExpression;
}

async function runAedSelect(whereClause = '', params = [], orderClause = '') {
  const spatialSql = `SELECT ${selectColumns(SPATIAL_TAMBON_EXPR)} FROM aed a ${whereClause} ${orderClause}`.trim();

  try {
    return await query(spatialSql, params);
  } catch (error) {
    if (!isSpatialDependencyError(error)) throw error;

    const fallbackTambonExpression = await resolveTambonExpression();
    const fallbackSql = `SELECT ${selectColumns(fallbackTambonExpression)} FROM aed a ${whereClause} ${orderClause}`.trim();
    console.warn('AED spatial tambon lookup unavailable, using fallback query:', error?.message || error);
    return query(fallbackSql, params);
  }
}

export async function selectAedList() {
  return runAedSelect('', [], 'ORDER BY a.id ASC');
}

export async function selectAedById(id) {
  return runAedSelect('WHERE a.id = ?', [id]);
}
