<?php

declare(strict_types=1);

namespace App\Infrastructure\Client\Actions;

use App\Support\Actions\JodiAction;
use Illuminate\Http\JsonResponse;

class GetAssetLinks extends JodiAction
{
    public function handle(): array
    {
        $appId = config('app.id');
        $fingerprints = config('assetlinks.sha256_cert_fingerprints');

        if (! $appId || $fingerprints === []) {
            return [];
        }

        return [
            [
                'relation' => ['delegate_permission/common.handle_all_urls'],
                'target' => [
                    'namespace' => 'android_app',
                    'package_name' => $appId,
                    'sha256_cert_fingerprints' => $fingerprints,
                ],
            ],
        ];
    }

    public function asController(): JsonResponse
    {
        return response()->json($this->handle());
    }
}
