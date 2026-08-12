<?php

declare(strict_types=1);

return [
    'sha256_cert_fingerprints' => [...array_filter(explode(
        ',',
        (string) env('ASSETLINKS_SHA256_CERT_FINGERPRINTS', ''),
    ))],
];
