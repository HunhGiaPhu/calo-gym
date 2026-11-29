import Dexie from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import seedFoods from './data/foods.json'
import renameFoods from './data/foods_rename.json'
import { normalizeBackup, nutrients, today, weekStart } from './calc'

export const db = new Dexie('calo-gym')
db.version(1).stores({
  foods: '++id, name',
  combos: '++id, name',
  logs: '++id, date',
  workouts: '++id, name',
  sessions: '++id, date, exercise',
  weights: 'date',
  settings: 'key',
})
const SPLIT = ['Push', 'Pull', 'Leg', 'Back + Chest', 'Arm + Vai + Abs']

// Thêm các buổi tập mặc định còn thiếu (so theo tên), bài tập để người dùng tự nhập.
async function addSplit(tx) {
  const have = new Set((await tx.table('workouts').toArray()).map((w) => w.name.toLowerCase()))
  await tx.table('workouts').bulkAdd(SPLIT.filter((n) => !have.has(n.toLowerCase())).map((name) => ({ name, items: [] })))
}

// v2: không đổi bảng, chỉ để chạy addSplit một lần trên máy đã cài từ trước.
db.version(2).stores({}).upgrade(addSplit)
// v3: máy đã cài từ trước có danh sách món tên tiếng Anh (bị rớt chữ f khi nhập Excel) → đổi sang tên tiếng Việt.
// Chỉ đổi đúng các món gốc; món người dùng tự thêm và nhật ký cũ giữ nguyên.
db.version(3).stores({}).upgrade((tx) =>
  tx.table('foods').toCollection().modify((f) => { if (renameFoods[f.name]) f.name = renameFoods[f.name] }))
// v4 thêm bảng ảnh món; chỉ thêm bảng, không cần upgrade.
db.version(4).stores({ photos: '++id, date' })
// v5 chuyển lịch cũ thành lịch tuần hiện tại, chạy 1 lần (giữ key 'schedule' cũ).
db.version(5).stores({}).upgrade(async (tx) => {
  const s = tx.table('settings')
  const old = await s.get('schedule')
  if (old && !(await s.get('weekSchedules'))) await s.put({ key: 'weekSchedules', value: { [weekStart(today())]: old.value } })
})
db.on('populate', async (tx) => {
  await tx.table('foods').bulkAdd(seedFoods)
  await addSplit(tx)
})

// Xin trình duyệt đừng tự xoá dữ liệu khi máy đầy bộ nhớ.
navigator.storage?.persist?.()

export const TABLES = ['foods', 'combos', 'logs', 'workouts', 'sessions', 'weights', 'settings', 'photos']

export const setSetting = (key, value) => db.settings.put({ key, value })

export const addLog = (date, meal, food, qty, extra = {}) =>
  db.logs.add({ date, meal, foodId: food.id, name: food.name, unit: food.unit, ...(food.liq && { liq: true }), qty, ...nutrients(food, qty), ...extra })

export const savePhoto = (date, src) => db.photos.add({ date, src })

export async function deleteLog(id) {
  await db.transaction('rw', db.logs, db.photos, async () => {
    const log = await db.logs.get(id)
    if (!log) return
    await db.logs.delete(id)
    if (log.photoId && (await db.logs.filter((l) => l.photoId === log.photoId).count()) === 0) {
      await db.photos.delete(log.photoId)
    }
  })
}

// Ghi cân cho một ngày; cân của hôm nay thì cập nhật luôn hồ sơ để mục tiêu kcal đi theo cân mới.
export async function logWeight(kg, date = today()) {
  await db.weights.put({ date, kg })
  const p = await db.settings.get('profile')
  if (p && date === today()) await setSetting('profile', { ...p.value, weight: kg })
}

export function useSetting(key, fallback) {
  const row = useLiveQuery(() => db.settings.get(key), [key])
  return row ? row.value : fallback
}

export async function exportAll() {
  const out = { app: 'calo-gym', version: 1 }
  for (const t of TABLES) out[t] = await db.table(t).toArray()
  return out
}

export async function importAll(data) {
  // File backup là dữ liệu từ ngoài: kiểm tra trước khi xoá dữ liệu hiện tại.
  const clean = normalizeBackup(data, TABLES)
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear()
      await db.table(t).bulkAdd(clean[t])
    }
  })
}
