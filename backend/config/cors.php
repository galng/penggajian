<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],

    'allowed_origins' => explode(',', env('CORS_ALLOWED_ORIGINS', 'http://localhost:5173,http://localhost:3000,http://localhost:8080,http://192.168.2.197:8080,http://192.168.2.197:3000')),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Content-Type','Authorization','X-Requested-With','X-Device-Fingerprint','X-XSRF-TOKEN','Accept'],

    'exposed_headers' => ['X-RateLimit-Remaining','Retry-After'],

    'max_age' => 3600,

    'supports_credentials' => true,
];
