import assert from 'node:assert/strict'
import { hitungPenilaian, labelSkorAkhir } from '../src/lib/penilaian.js'

const objektif = [
  { id: 'o1', jawaban: 1, poin: 5 },
  { id: 'o2', jawaban: 2, poin: 10 },
  { id: 'o3', jawaban: 0 },
]

const essay = [
  { id: 'e1', poin: 20 },
  { id: 'e2', poin: 5 },
]

const hasil = hitungPenilaian({
  soalObjektif: objektif,
  soalEssay: essay,
  jawabanObjektif: { o1: 1, o2: 0, o3: 0 },
  hasilEssay: { e1: { skor: 75 }, e2: { skor: 40 } },
})

assert.equal(hasil.poinObjektif, 6, 'PG benar memakai poin soal, soal tanpa poin dianggap 1')
assert.equal(hasil.poinObjektifMaks, 16, 'total poin PG')
assert.equal(hasil.poinEssay, 17, 'essay dikonversi dari skor 0-100 ke poin maksimal')
assert.equal(hasil.poinEssayMaks, 25, 'total poin essay')
assert.equal(hasil.poinDidapat, 23, 'total poin didapat')
assert.equal(hasil.poinMaks, 41, 'total poin maksimal')
assert.equal(hasil.nilaiObjektif, 38, 'persentase PG')
assert.equal(hasil.nilaiEssay, 68, 'persentase essay')
assert.equal(labelSkorAkhir({ poin_didapat: 23, poin_maks: 41 }), '23/41')
assert.equal(labelSkorAkhir({ nilai_akhir: 85 }), '85')
assert.equal(labelSkorAkhir(null), '—')

const kosong = hitungPenilaian({
  soalObjektif: [{ id: 'o1', jawaban: 0, poin: 2 }],
  soalEssay: [{ id: 'e1', poin: 10 }],
})
assert.equal(kosong.poinDidapat, 0)
assert.equal(kosong.poinMaks, 12)

console.log('Semua uji penilaian poin lulus.')
