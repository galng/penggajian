<?php

namespace App\Console\Commands;

use App\Models\AuditLog;
use Illuminate\Console\Command;

class VerifyAuditChain extends Command
{
    protected $signature = 'audit:verify-chain';
    protected $description = 'Verify integrity of the audit log hash chain';

    public function handle(): int
    {
        $this->info('Verifying audit log chain...');

        $results = AuditLog::verifyChain();
        $total = count($results);
        $valid = 0;
        $invalid = 0;

        foreach ($results as $r) {
            if ($r['hash_valid'] && $r['chain_valid']) {
                $valid++;
            } else {
                $invalid++;
                $this->error("Entry #{$r['id']}: hash_valid={$r['hash_valid']}, chain_valid={$r['chain_valid']}");
            }
        }

        $this->info("Total: {$total}, Valid: {$valid}, Invalid: {$invalid}");

        return $invalid === 0 ? self::SUCCESS : self::FAILURE;
    }
}
