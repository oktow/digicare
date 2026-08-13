<?php

return [
    'name' => env('APP_NAME', 'DigiCare'),
    'env' => env('APP_ENV', 'production'),
    'debug' => (bool) env('APP_DEBUG', false),
    'url' => env('APP_URL', 'http://localhost'),
    'timezone' => 'Asia/Jakarta',
    'locale' => 'id',
    'fallback_locale' => 'en',
    'cipher' => 'AES-256-CBC',
    'key' => env('APP_KEY'),
    'simrs_api_url' => env('SIMRS_API_URL', ''),
    'simrs_api_key' => env('SIMRS_API_KEY', ''),
    'simrs_ruangan' => [
        ['id' => '102010301', 'nama' => 'CEMPAKA', 'tt' => 44],
        ['id' => '102010302', 'nama' => 'BOUGENVILLE', 'tt' => 49],
        ['id' => '102010303', 'nama' => 'SERUNI', 'tt' => 43],
        ['id' => '102010304', 'nama' => 'ASOKA', 'tt' => 40],
        ['id' => '102010305', 'nama' => 'PERINATALOGI', 'tt' => 34],
        ['id' => '102010306', 'nama' => 'TERATAI', 'tt' => 17],
        ['id' => '102010307', 'nama' => 'ICU', 'tt' => 14],
        ['id' => '102010308', 'nama' => 'ICU INFEKSIUS', 'tt' => 4],
        ['id' => '102010309', 'nama' => 'SEROJA INFEKSIUS', 'tt' => 22],
        ['id' => '102010312', 'nama' => 'KRIS TULIP', 'tt' => 32],
    ],
];
