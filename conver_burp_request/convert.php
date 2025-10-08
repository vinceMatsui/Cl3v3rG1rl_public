<?php
// burp_to_raw.php
// Usage: php burp_to_raw.php burp_export.xml outdir
// Writes files: outdir/req_0001.http and outdir/all_requests.txt

if ($argc < 3) {
    echo "Usage: php {$argv[0]} burp_export.xml outdir\n";
    exit(1);
}

$xmlFile = $argv[1];
$outDir = rtrim($argv[2], DIRECTORY_SEPARATOR);

if (!file_exists($xmlFile)) {
    echo "File not found: $xmlFile\n";
    exit(2);
}

if (!is_dir($outDir)) {
    if (!mkdir($outDir, 0755, true)) {
        echo "Unable to create out directory: $outDir\n";
        exit(3);
    }
}

$xmlRaw = file_get_contents($xmlFile);
if ($xmlRaw === false) {
    echo "Cannot read file: $xmlFile\n";
    exit(4);
}

$xmlSanitized = preg_replace('/<!DOCTYPE[^>]*\[[\s\S]*?\]>/i', '', $xmlRaw);
$xmlSanitized = preg_replace('/<!DOCTYPE[^>]*>/i', '', $xmlSanitized);

// Use libxml errors and no external entity loading
libxml_use_internal_errors(true);

$xml = simplexml_load_string($xmlSanitized, 'SimpleXMLElement', LIBXML_NOCDATA);
if ($xml === false) {
    echo "Failed to parse XML. libxml errors:\n";
    foreach (libxml_get_errors() as $err) {
        echo "\t", $err->message;
    }
    libxml_clear_errors();
    exit(5);
}

$items = $xml->xpath('/items/item');
if ($items === false) $items = [];

$count = 0;
$allPath = $outDir . DIRECTORY_SEPARATOR . 'all_requests.txt';
@unlink($allPath);
$allHandle = fopen($allPath, 'w');

foreach ($items as $item) {
    $count++;
    $reqNode = $item->request;
    if ($reqNode === null) continue;


    $attrs = $reqNode->attributes();
    $isB64 = false;
    if ($attrs && isset($attrs['base64']) && strtolower((string)$attrs['base64']) === 'true') {
        $isB64 = true;
    }

    $raw = (string)$reqNode;

    if ($isB64) {
        $decoded = @base64_decode($raw, true);
        if ($decoded === false || $decoded === null) {
            // fallback: try to remove whitespace and decode
            $decoded = base64_decode(trim($raw));
        }
        $rawRequest = $decoded === false ? $raw : $decoded;
    } else {
        $rawRequest = $raw;
    }

    $rawRequest = ltrim($rawRequest, "\r\n");

    $filename = sprintf('req_%04d.http', $count);
    $path = $outDir . DIRECTORY_SEPARATOR . $filename;
    $written = file_put_contents($path, $rawRequest);
    if ($written === false) {
        echo "Failed to write $path\n";
        continue;
    }

    if ($allHandle) {
        fwrite($allHandle, "----- REQUEST {$count} ({$filename}) -----\n");
        fwrite($allHandle, $rawRequest . "\n\n");
    }

    echo "Wrote $path\n";
}

if ($allHandle) fclose($allHandle);

echo "Done. Wrote {$count} requests to {$outDir}\n";
exit(0);