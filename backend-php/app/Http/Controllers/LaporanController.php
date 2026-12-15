<?php

namespace App\Http\Controllers;

use App\Models\Insiden;
use App\Models\Komplain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LaporanController extends Controller
{
    public function terverifikasi(Request $request): JsonResponse
    {
        $jenis = $request->query('jenis', 'semua');
        $dari = $request->query('dari');
        $sampai = $request->query('sampai');

        $items = collect();

        if (in_array($jenis, ['semua', 'komplain'], true)) {
            $query = Komplain::with('verifier')->whereNotNull('verified_at');
            if ($dari) {
                $query->whereDate('verified_at', '>=', $dari);
            }
            if ($sampai) {
                $query->whereDate('verified_at', '<=', $sampai);
            }

            $items = $items->merge($query->get()->map(fn (Komplain $item) => [
                'jenis' => 'Komplain',
                'id' => $item->id,
                'tanggal_kejadian' => $item->tanggal_diterima?->format('Y-m-d'),
                'subjek' => $item->nama,
                'ringkasan' => $item->komplain,
                'grading' => $item->grading,
                'verified_at' => $item->verified_at?->toISOString(),
                'verified_by' => $item->verified_by,
                'verified_by_name' => $item->verifier?->full_name,
                'link' => '/komplain/'.$item->id,
            ]));
        }

        if (in_array($jenis, ['semua', 'insiden'], true)) {
            $query = Insiden::with('verifier')->whereNotNull('verified_at');
            if ($dari) {
                $query->whereDate('verified_at', '>=', $dari);
            }
            if ($sampai) {
                $query->whereDate('verified_at', '<=', $sampai);
            }

            $items = $items->merge($query->get()->map(fn (Insiden $item) => [
                'jenis' => 'Insiden',
                'id' => $item->id,
                'tanggal_kejadian' => $item->tgl_kejadian?->format('Y-m-d'),
                'subjek' => $item->nama_pasien,
                'ringkasan' => $item->kronologi_insiden ?: $item->jenis_insiden,
                'grading' => $item->grading_risiko,
                'verified_at' => $item->verified_at?->toISOString(),
                'verified_by' => $item->verified_by,
                'verified_by_name' => $item->verifier?->full_name,
                'link' => '/insiden/'.$item->id,
            ]));
        }

        $items = $items->sortByDesc(fn (array $item) => $item['verified_at'])->values();

        return response()->json([
            'items' => $items,
            'total' => $items->count(),
        ]);
    }
}
