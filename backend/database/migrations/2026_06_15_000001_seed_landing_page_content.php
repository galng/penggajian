<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $controller = new App\Http\Controllers\Api\LandingContentController();
        $default = $controller->defaultContent();

        Setting::updateOrCreate(
            ['key' => 'landing_page'],
            ['value' => json_encode($default)]
        );
    }

    public function down(): void
    {
        Setting::where('key', 'landing_page')->delete();
    }
};
