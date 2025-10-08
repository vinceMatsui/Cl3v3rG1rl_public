<?php
// Récupère le chemin du dossier JSON

if(empty($_GET['path'])){
  $jsonDir = "../OUT/";
}
else{
  $jsonDir = $_GET['path'];//check ici path etc..;
}
// Vérifie que le dossier existe
if (!is_dir($jsonDir)) {
    die("Dossier JSON introuvable : $jsonDir");
}

// Récupère tous les fichiers .json
$jsonFiles = glob("$jsonDir/*.json");

$data = [];
foreach ($jsonFiles as $file) {
    $content = json_decode(file_get_contents($file), true);
    if (!$content) continue;

    $url     = $content['url'] ?? '';
    $rawReq  = $content['rawReq'] ?? '';

    foreach ($content['points_of_injection'] ?? [] as $poiArray) {
        foreach ($poiArray as $poi) {
            $data[] = [
                "type"      => $poi['type'] ?? '',
                "paramKey"  => $poi['parameter_injected']['key'] ?? '',
                "paramVal"  => $poi['parameter_injected']['value'] ?? '',
                "element"   => $poi['element_injected'] ?? '',
                "url"       => $poi['url'] ?? $url,
                "rawReq"    => $rawReq
            ];
        }
    }
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Analyse des Injections</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0-alpha1/dist/css/bootstrap.min.css" rel="stylesheet">
  <style>
    .popup {
      display:none; position:fixed; left:50%; top:50%;
      transform:translate(-50%,-50%);
      width:80%; height:60%; background:#f9f9f9;
      border:1px solid #ccc; padding:10px; z-index:1000; overflow:auto;
    }
    .popup .close { position:absolute; top:10px; right:10px; cursor:pointer; }
  </style>
</head>
<body class="bg-light">
<div class="container mt-5">
  <h1>Analyse des Injections (<?= count($data) ?>)</h1>

  <!-- Champ de recherche -->
  <div class="mb-3">
    <input type="text" id="searchInput" class="form-control" placeholder="Rechercher une URL ou un paramètre...">
  </div>

  <table class="table table-bordered table-hover" id="resultsTable">
    <thead>
      <tr>
        <th>Type</th>
        <th>Paramètre</th>
        <th>Payload</th>
        <th>Élément</th>
        <th>URL</th>
        <th>Requête brute</th>
      </tr>
    </thead>
    <tbody>
      <?php foreach ($data as $entry): ?>
        <tr>
          <td><?= htmlspecialchars($entry['type']) ?></td>
          <td><?= htmlspecialchars($entry['paramKey']) ?></td>
          <td><?= htmlspecialchars($entry['paramVal']) ?></td>
          <td><?= htmlspecialchars($entry['element']) ?></td>
          <td><a href="<?= htmlspecialchars($entry['url']) ?>" target="_blank"><?= htmlspecialchars($entry['url']) ?></a></td>
          <td><a href="#" class="showRaw" data-raw="<?= htmlspecialchars($entry['rawReq']) ?>">Voir</a></td>
        </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</div>

<div id="popup" class="popup">
  <span class="close">X</span>
  <pre id="popupContent"></pre>
</div>

<script>
  // Popup pour afficher la requête brute
  document.querySelectorAll('.showRaw').forEach(btn=>{
    btn.addEventListener('click', e=>{
      e.preventDefault();
      document.getElementById('popupContent').textContent = btn.dataset.raw;
      document.getElementById('popup').style.display = 'block';
    });
  });
  document.querySelector('.close').addEventListener('click', ()=>{
    document.getElementById('popup').style.display = 'none';
  });

  // Recherche / filtre sur le tableau
  const searchInput = document.getElementById('searchInput');
  searchInput.addEventListener('keyup', function() {
    const filter = this.value.toLowerCase();
    const rows = document.querySelectorAll("#resultsTable tbody tr");

    rows.forEach(row => {
      const text = row.innerText.toLowerCase();
      row.style.display = text.includes(filter) ? "" : "none";
    });
  });
</script>
<!-- si  tu lis ça ! sache que les lions ont perdus plus de 80% de leurs effectifs dans la nature depuis les 90s à cause du manque de régulation de la chasse aux trophés -->
</body>
</html>