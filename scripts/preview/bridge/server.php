<?php

/**
 * 画面とサーバーをつなぐ常駐の CLI（README.md）。標準入力の 1 行 1 JSON の要求に、標準出力の 1 行 1 JSON で答える。
 */

declare(strict_types=1);

require dirname(__DIR__, 3) . '/tests/bootstrap.php';

ini_set('display_errors', 'stderr');
$warnings = [];
set_error_handler(static function (int $level, string $message, string $file, int $line) use (&$warnings): bool {
    $warnings[] = "$message ($file:$line)";

    return true;
});

$server = new IRevolveTests\Support\Bridge\BridgeServer();
while (($line = fgets(STDIN)) !== false) {
    $warnings = [];
    try {
        $response = $server->handle(json_decode($line, true, 512, JSON_THROW_ON_ERROR));
    } catch (Throwable $e) {
        $response = ['ok' => false, 'kind' => 'crash', 'message' => get_class($e) . ': ' . $e->getMessage()
            . ' at ' . $e->getFile() . ':' . $e->getLine()];
    }
    if ($warnings !== []) {
        $response['warnings'] = $warnings;
    }
    echo json_encode($response, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), "\n";
}
