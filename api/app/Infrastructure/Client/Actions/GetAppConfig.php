<?php

declare(strict_types=1);

namespace App\Infrastructure\Client\Actions;

use App\Infrastructure\Firebase\Configuration\FirebaseConfigurationProvider;
use App\Support\Actions\JodiAction;
use Illuminate\Http\Response;

class GetAppConfig extends JodiAction
{
    public function handle(): string
    {
        $json = json_encode(
            [
                'url' => config('app.url'),
                'env' => config('app.env'),
                'debug' => config('app.debug'),
                'firebase' => [
                    'config' => FirebaseConfigurationProvider::web(),
                    'vapidKey' => config('services.firebase.vapid_key'),
                ],
            ],
            flags: JSON_THROW_ON_ERROR,
        );

        return "window.__JODI_APP_CONFIG__ = {$json};";
    }

    public function asController(): Response
    {
        return response($this->handle())
            ->header('Content-Type', 'application/javascript')
            ->header('Cache-Control', 'no-cache');
    }
}
