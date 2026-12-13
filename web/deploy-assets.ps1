$ErrorActionPreference = 'Stop'
$stage = New-Item -ItemType Directory -Path (Join-Path $env:TEMP "toon-guide-$([guid]::NewGuid())")
Push-Location $PSScriptRoot
try {
    Copy-Item Dockerfile.assets, Caddyfile.assets, public $stage -Recurse
    $private = New-Item -ItemType Directory -Path "$stage\toonrain"
    $source = '..\..\blender\guide-private'
    Copy-Item "$source\assets", "$source\blend", "$source\ref", "$source\goal" $private -Recurse
    if ((Get-FileHash public\assets\character.glb).Hash -eq (Get-FileHash "$private\assets\character.glb").Hash) {
        throw 'Expected different meshes in the practice and ToonRain guides.'
    }
    railway up $stage --path-as-root --service toon-guide-assets --ci
    if ($LASTEXITCODE) { throw 'Railway asset deployment failed.' }
} finally {
    Pop-Location
    Remove-Item $stage -Recurse -Force
}
