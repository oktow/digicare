<?php

namespace App\Http\Controllers;

use App\Http\Requests\InsidenRequest;
use App\Models\Insiden;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InsidenController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Insiden::with('verifier');

        if ($s = $request->search) {
            $query->where(function ($q) use ($s) {
                $q->where('nama_pasien', 'like', "%{$s}%")
                  ->orWhere('no_rm', 'like', "%{$s}%")
                  ->orWhere('kronologi_insiden', 'like', "%{$s}%");
            });
        }
        if ($request->jenis_insiden) $query->where('jenis_insiden', $request->jenis_insiden);
        if ($request->unit) $query->where('unit_tempat_insiden', 'like', "%{$request->unit}%");
        if ($request->grading_risiko) $query->where('grading_risiko', $request->grading_risiko);
        if ($request->dampak_pasien) $query->where('dampak_pasien', str_replace(' ', '_', $request->dampak_pasien));
        if ($request->probabilitas) $query->where('probabilitas', str_replace(' ', '_', $request->probabilitas));
        if ($request->tgl_awal) $query->whereDate('tgl_kejadian', '>=', $request->tgl_awal);
        if ($request->tgl_akhir) $query->whereDate('tgl_kejadian', '<=', $request->tgl_akhir);

        $page = max(1, (int) $request->page);
        $size = min(100, max(1, (int) ($request->size ?? 20)));
        $total = $query->count();

        $items = $query->orderBy('tgl_kejadian', 'desc')
            ->orderBy('id', 'desc')
            ->skip(($page - 1) * $size)
            ->take($size)
            ->get();

        return response()->json([
            'items' => $items->map(fn($i) => $this->format($i)),
            'total' => $total,
            'page' => $page,
            'size' => $size,
            'pages' => $total > 0 ? (int) ceil($total / $size) : 0,
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $i = Insiden::find($id);
        if (!$i) return response()->json(['detail' => 'Insiden tidak ditemukan'], 404);
        return response()->json($this->format($i));
    }

    public function store(InsidenRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['created_by'] = $request->get('_user')->id;

        $grading = $data['grading_risiko'] ?? null;
        if (in_array($grading, ['Biru', 'Hijau'], true)) {
            $data['no_investigasi'] = $this->generateNoInvestigation($data['tgl_kejadian'] ?? null);
        }

        $i = Insiden::create($data);
        return response()->json($this->format($i), 201);
    }

    public function update(int $id, InsidenRequest $request): JsonResponse
    {
        $i = Insiden::find($id);
        if (!$i) return response()->json(['detail' => 'Insiden tidak ditemukan'], 404);

        if ($i->verified_at) {
            return response()->json([
                'detail' => 'Insiden sudah diverifikasi. Batalkan verifikasi terlebih dahulu untuk mengubah.'
            ], 403);
        }

        $user = $request->get('_user');
        $isOwner = $i->created_by !== null && (int) $i->created_by === (int) $user->id;
        if ($user->role !== 'admin' && !$isOwner) {
            return response()->json([
                'detail' => 'Anda hanya dapat mengubah insiden yang Anda buat sendiri'
            ], 403);
        }

        $data = $request->validated();
        $grading = $data['grading_risiko'] ?? $i->grading_risiko;
        if (in_array($grading, ['Biru', 'Hijau'], true) && !$i->no_investigasi) {
            $data['no_investigasi'] = $this->generateNoInvestigation($data['tgl_kejadian'] ?? $i->tgl_kejadian);
        }

        $i->update($data);
        return response()->json($this->format($i));
    }

    public function destroy(int $id): JsonResponse
    {
        $i = Insiden::find($id);
        if (!$i) return response()->json(['detail' => 'Insiden tidak ditemukan'], 404);

        if ($i->verified_at) {
            return response()->json([
                'detail' => 'Insiden sudah diverifikasi. Batalkan verifikasi terlebih dahulu untuk menghapus.'
            ], 403);
        }

        $i->delete();
        return response()->json(['message' => 'Insiden berhasil dihapus']);
    }

    public function verify(int $id, Request $request): JsonResponse
    {
        $i = Insiden::find($id);
        if (!$i) return response()->json(['detail' => 'Insiden tidak ditemukan'], 404);

        if (!$i->verified_at) {
            $i->forceFill([
                'verified_at' => now(),
                'verified_by' => $request->get('_user')->id,
            ])->save();
        }

        $i->load('verifier');
        return response()->json($this->format($i));
    }

    public function unverify(int $id): JsonResponse
    {
        $i = Insiden::find($id);
        if (!$i) return response()->json(['detail' => 'Insiden tidak ditemukan'], 404);

        $i->forceFill(['verified_at' => null, 'verified_by' => null])->save();
        $i->load('verifier');
        return response()->json($this->format($i));
    }

    private function format($i): array
    {
        return [
            'id' => $i->id,
            'nama_pasien' => $i->nama_pasien,
            'no_rm' => $i->no_rm,
            'unit_tempat_insiden' => $i->unit_tempat_insiden,
            'usia_pasien' => $i->usia_pasien,
            'penanggung_biaya' => $i->penanggung_biaya,
            'jenis_kelamin' => $i->jenis_kelamin,
            'tgl_masuk_rs' => $i->tgl_masuk_rs?->format('Y-m-d'),
            'tgl_kejadian' => $i->tgl_kejadian?->format('Y-m-d'),
            'waktu_insiden' => $i->waktu_insiden,
            'kronologi_insiden' => $i->kronologi_insiden,
            'jenis_insiden' => $i->jenis_insiden,
            'spesialisasi' => $i->spesialisasi,
            'dampak_pasien' => $i->dampak_pasien,
            'probabilitas' => $i->probabilitas,
            'pelapor' => $i->pelapor,
            'tipe_pasien' => $i->tipe_pasien,
            'tempat_insiden' => $i->tempat_insiden,
            'unit_penyebab' => $i->unit_penyebab,
            'tindak_lanjut_segera' => $i->tindak_lanjut_segera,
            'tindak_lanjut_oleh' => $i->tindak_lanjut_oleh,
            'pernah_terjadi_sebelumnya' => $i->pernah_terjadi_sebelumnya,
            'grading_risiko' => $i->grading_risiko,
            'no_investigasi' => $i->no_investigasi,
            'penyebab_langsung' => $i->penyebab_langsung,
            'akar_masalah' => $i->akar_masalah,
            'rekomendasi' => $i->rekomendasi,
            'tindak_lanjut_investigasi' => $i->tindak_lanjut_investigasi,
            'ketua_tim' => $i->ketua_tim,
            'anggota_tim' => $i->anggota_tim,
            'tanggal_investigasi' => $i->tanggal_investigasi?->format('Y-m-d'),
            'status_investigasi' => $this->investigationStatus($i),
            'is_verified' => $i->verified_at !== null,
            'verified_at' => $i->verified_at?->toISOString(),
            'verified_by' => $i->verified_by,
            'verified_by_name' => $i->verifier?->full_name,
            'created_by' => $i->created_by,
            'created_at' => $i->created_at?->toISOString(),
            'updated_at' => $i->updated_at?->toISOString(),
        ];
    }

    private function investigationStatus($i): string
    {
        if (!in_array($i->grading_risiko, ['Biru', 'Hijau'], true)) {
            return 'tidak_perlu';
        }

        $required = [
            $i->no_investigasi,
            $i->penyebab_langsung,
            $i->akar_masalah,
            $i->rekomendasi,
            $i->tindak_lanjut_investigasi,
            $i->ketua_tim,
            $i->anggota_tim,
        ];

        $complete = collect($required)->every(
            fn ($value) => $value !== null && trim((string) $value) !== ''
        );

        return $complete ? 'selesai' : 'belum';
    }

    private function generateNoInvestigation($date): string
    {
        $ref = $date ? \Carbon\Carbon::parse($date) : now();
        $year = (int) $ref->format('Y');
        $month = (int) $ref->format('n');

        $romanMonths = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
        $suffix = '/IKP/' . $romanMonths[$month] . '/' . $year;

        $sequence = Insiden::where('no_investigasi', 'like', '%' . $suffix)->count() + 1;

        do {
            $number = str_pad((string) $sequence, 3, '0', STR_PAD_LEFT) . $suffix;
            $sequence++;
        } while (Insiden::where('no_investigasi', $number)->exists());

        return $number;
    }
}
