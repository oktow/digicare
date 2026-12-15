<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class KomplainRequest extends FormRequest
{
    public function authorize(): true { return true; }
    public function rules(): array
    {
        return [
            'tanggal_diterima' => 'sometimes|date|nullable',
            'nama' => 'sometimes|string|max:100|nullable',
            'alamat' => 'sometimes|string|nullable',
            'instalasi' => 'sometimes|string|max:50|nullable',
            'unit_ruang' => 'sometimes|string|max:100|nullable',
            'komplain' => 'sometimes|string|nullable',
            'perihal_telaah' => 'sometimes|string|nullable',
            'sarana_komplain' => 'sometimes|nullable|in:Langsung,Hallo_Murjani,Kotak_Saran,Unit_Handling_Komplain',
            'grading' => 'sometimes|nullable|in:Hijau,Kuning,Merah',
            'tindak_lanjut' => 'sometimes|string|nullable',
            'tanggal_diselesaikan' => 'sometimes|date|nullable',
            'status_waktu' => 'sometimes|nullable|in:kurang_60,lebih_60',
            'bukti_tindak_lanjut' => 'sometimes|string|nullable',
            'nama_petugas' => 'sometimes|string|max:100|nullable',
        ];
    }

    protected function prepareForValidation(): void
    {
        $sarana = $this->input('sarana_komplain');
        if (is_string($sarana) && $sarana !== '') {
            $this->merge([
                'sarana_komplain' => match ($sarana) {
                    'Hallo Murjani' => 'Hallo_Murjani',
                    'Kotak Saran' => 'Kotak_Saran',
                    'Unit Handling Komplain' => 'Unit_Handling_Komplain',
                    default => $sarana,
                },
            ]);
        }

        $status = $this->input('status_waktu');
        if (is_string($status) && $status !== '') {
            $this->merge([
                'status_waktu' => match ($status) {
                    '<60 Menit' => 'kurang_60',
                    '>60 Menit' => 'lebih_60',
                    default => $status,
                },
            ]);
        }
    }
}
