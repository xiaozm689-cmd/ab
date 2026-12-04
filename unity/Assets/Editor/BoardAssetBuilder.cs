using UnityEditor;
using UnityEngine;
using System.IO;
using System.Collections.Generic;

public static class BoardAssetBuilder
{
    const string Root = "Assets/Art/Board";
    const string Materials = Root + "/Materials";
    const string Models = Root + "/Models";
    const string Prefabs = "Assets/Prefabs/Board";
    const string PrefabPath = Prefabs + "/PuzzleBoard.prefab";
    public const float CellSize = 1.15f;
    const int Columns = 6, Rows = 8;
    const float TileSize = 1.08f;
    const float BoardTop = 0.36f;
    const float WallHeight = 0.78f;
    const float WallWidth = CellSize * 0.48f;

    static void EnsureFolders()
    {
        foreach (var p in new[] { "Assets/Art", Root, Materials, Models, "Assets/Prefabs", Prefabs })
            if (!AssetDatabase.IsValidFolder(p)) {
                var parent = Path.GetDirectoryName(p).Replace('\\', '/');
                AssetDatabase.CreateFolder(parent, Path.GetFileName(p));
            }
    }

    static Material Mat(string name, Color color, float smooth = 0.18f)
    {
        string path = Materials + "/" + name + ".mat";
        var shader = Shader.Find("Universal Render Pipeline/Lit");
        if (shader == null) shader = Shader.Find("Standard");
        if (shader == null) shader = Shader.Find("Unlit/Color");
        var m = AssetDatabase.LoadAssetAtPath<Material>(path);
        if (m == null) { m = new Material(shader); AssetDatabase.CreateAsset(m, path); }
        m.shader = shader;
        m.color = color;
        if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smooth);
        if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", 0.02f);
        EditorUtility.SetDirty(m);
        return m;
    }

    static Mesh RoundedBoxMesh(string meshName, string path, float radius)
    {
        var mesh = AssetDatabase.LoadAssetAtPath<Mesh>(path);
        if (mesh == null) mesh = new Mesh { name = meshName }; else mesh.Clear();
        const int steps = 10;
        Vector3[] normals = { Vector3.right, Vector3.left, Vector3.up, Vector3.down, Vector3.forward, Vector3.back };
        Vector3[] us = { Vector3.back, Vector3.forward, Vector3.right, Vector3.right, Vector3.right, Vector3.left };
        Vector3[] vs = { Vector3.up, Vector3.up, Vector3.back, Vector3.forward, Vector3.up, Vector3.up };
        var verts = new List<Vector3>();
        var tris = new List<int>();
        for (int f = 0; f < 6; f++) {
            int start = verts.Count;
            for (int y = 0; y <= steps; y++) for (int x = 0; x <= steps; x++) {
                float a = -0.5f + x / (float)steps, b = -0.5f + y / (float)steps;
                Vector3 point = normals[f] * 0.5f + us[f] * a + vs[f] * b;
                Vector3 inner = new Vector3(Mathf.Clamp(point.x, -0.5f + radius, 0.5f - radius), Mathf.Clamp(point.y, -0.5f + radius, 0.5f - radius), Mathf.Clamp(point.z, -0.5f + radius, 0.5f - radius));
                Vector3 delta = point - inner;
                verts.Add(inner + delta.normalized * radius);
            }
            for (int y = 0; y < steps; y++) for (int x = 0; x < steps; x++) {
                int i = start + y * (steps + 1) + x;
                tris.Add(i); tris.Add(i + 1); tris.Add(i + steps + 1);
                tris.Add(i + 1); tris.Add(i + steps + 2); tris.Add(i + steps + 1);
            }
        }
        mesh.name = meshName;
        mesh.SetVertices(verts);
        mesh.SetTriangles(tris, 0);
        mesh.RecalculateNormals();
        mesh.RecalculateBounds();
        if (AssetDatabase.GetAssetPath(mesh) == "") AssetDatabase.CreateAsset(mesh, path); else EditorUtility.SetDirty(mesh);
        return mesh;
    }

    static GameObject AddBlock(Transform parent, string name, Mesh mesh, Material material, Vector3 position, Vector3 scale)
    {
        var go = new GameObject(name);
        go.transform.SetParent(parent, false);
        go.transform.localPosition = position;
        go.transform.localScale = scale;
        go.AddComponent<MeshFilter>().sharedMesh = mesh;
        go.AddComponent<MeshRenderer>().sharedMaterial = material;
        go.AddComponent<BoxCollider>().size = Vector3.one;
        return go;
    }

    static void AddWallSegment(Transform parent, string name, Mesh mesh, Material material, Vector3 pos, Vector3 scale, bool isDoor)
    {
        var go = AddBlock(parent, name, mesh, material, pos, scale);
        if (isDoor) go.tag = "Untagged";
    }

    static void AddPieces(Transform parent, Mesh mesh, Material red, Material blue, Material yellow)
    {
        var colors = new[] { red, blue, yellow };
        string[] ids = { "Red", "Blue", "Yellow" };
        bool[,] used = new bool[Columns, Rows];
        var rng = new System.Random(20261204);
        int index = 0;
        for (int z = 0; z < Rows; z++) for (int x = 0; x < Columns; x++) {
            if (used[x,z] || rng.NextDouble() < 0.16) continue;

            int w = 0, h = 0;
            double shape = rng.NextDouble();
            if (shape < 0.27 && x + 1 < Columns && !used[x+1,z] &&
                z + 1 < Rows && !used[x,z+1] && !used[x+1,z+1]) {
                w = 2; h = 2;
            } else if (shape < 0.68 && x + 1 < Columns && !used[x+1,z]) {
                w = 2; h = 1;
            } else if (z + 1 < Rows && !used[x,z+1]) {
                w = 1; h = 2;
            } else if (x + 1 < Columns && !used[x+1,z]) {
                w = 2; h = 1;
            } else {
                continue;
            }

            bool free = true;
            for (int dz=0; dz<h; dz++) for (int dx=0; dx<w; dx++)
                if (used[x+dx,z+dz]) free = false;
            if (!free) continue;
            for (int dz=0; dz<h; dz++) for (int dx=0; dx<w; dx++) used[x+dx,z+dz]=true;

            int ci = rng.Next(0,3);
            var go = AddBlock(parent, "Block_" + (++index) + "_" + ids[ci], mesh, colors[ci],
                new Vector3((x + (w-1)*0.5f - 2.5f)*CellSize, 0.59f, (z + (h-1)*0.5f - 3.5f)*CellSize),
                new Vector3(w*TileSize, 0.46f, h*TileSize));
            var block = go.AddComponent<PuzzleBlock>();
            block.colorId = ids[ci]; block.gridX=x; block.gridZ=z; block.width=w; block.height=h;
        }
    }

    public static GameObject BuildOrUpdatePrefab()
    {
        EnsureFolders();
        var tileMesh = RoundedBoxMesh("GridTile", Models + "/GridTile.asset", 0.045f);
        var baseMesh = RoundedBoxMesh("GridBacking", Models + "/GridBacking.asset", 0.035f);
        var blockMesh = RoundedBoxMesh("PuzzleBlockMesh", Models + "/PuzzleBlockMesh.asset", 0.12f);
        var tileMaterial = Mat("Grid_MidGray", new Color(0.48f, 0.50f, 0.53f), 0.16f);
        var gapMaterial = Mat("Grid_Gap_GrayWhite", new Color(0.82f, 0.83f, 0.84f), 0.12f);
        var wallMaterial = Mat("Wall_DarkGray", new Color(0.19f, 0.21f, 0.24f), 0.22f);
        var red = Mat("Block_Red", new Color(0.88f, 0.20f, 0.22f), 0.2f);
        var blue = Mat("Block_Blue", new Color(0.16f, 0.43f, 0.88f), 0.2f);
        var yellow = Mat("Block_Yellow", new Color(0.98f, 0.72f, 0.12f), 0.2f);

        var root = new GameObject("PuzzleBoard");
        var baseRoot = new GameObject("GridBacking"); baseRoot.transform.SetParent(root.transform, false);
        AddBlock(baseRoot.transform, "GrayWhite_Gap_Base", baseMesh, gapMaterial,
            new Vector3(0f, 0.05f, 0f), new Vector3(Columns*CellSize, 0.34f, Rows*CellSize));

        var tiles = new GameObject("GridTiles_6x8"); tiles.transform.SetParent(root.transform, false);
        for (int z = 0; z < Rows; z++) for (int x = 0; x < Columns; x++)
            AddBlock(tiles.transform, "Tile_" + (x+1) + "_" + (z+1), tileMesh, tileMaterial,
                new Vector3((x-2.5f)*CellSize, 0.29f, (z-3.5f)*CellSize),
                new Vector3(TileSize, 0.14f, TileSize));

        var walls = new GameObject("OuterWallsAndDoors"); walls.transform.SetParent(root.transform, false);
        float sideX = Columns*CellSize*0.5f + WallWidth*0.5f;
        float sideZ = Rows*CellSize*0.5f + WallWidth*0.5f;
        float wallY = BoardTop + WallHeight*0.5f;
        // Left and right: four wall strips each, each exactly two cells long.
        for (int i=0;i<4;i++) {
            float z = (i-1.5f)*2f*CellSize;
            bool leftDoor = i==1, rightDoor = i==1;
            AddWallSegment(walls.transform, leftDoor?"Door_Red":"Wall_Left_"+i, blockMesh, leftDoor?red:wallMaterial,
                new Vector3(-sideX,wallY,z), new Vector3(WallWidth,WallHeight,2f*CellSize), leftDoor);
            AddWallSegment(walls.transform, rightDoor?"Door_Yellow":"Wall_Right_"+i, blockMesh, rightDoor?yellow:wallMaterial,
                new Vector3(sideX,wallY,z), new Vector3(WallWidth,WallHeight,2f*CellSize), rightDoor);
        }
        // Top and bottom: three strips each.
        for (int i=0;i<3;i++) {
            float x = (i-1f)*2f*CellSize;
            bool topDoor = i==1;
            AddWallSegment(walls.transform, topDoor?"Door_Blue":"Wall_Top_"+i, blockMesh, topDoor?blue:wallMaterial,
                new Vector3(x,wallY,sideZ), new Vector3(2f*CellSize,WallHeight,WallWidth), topDoor);
            AddWallSegment(walls.transform, "Wall_Bottom_"+i, blockMesh, wallMaterial,
                new Vector3(x,wallY,-sideZ), new Vector3(2f*CellSize,WallHeight,WallWidth), false);
        }

        var pieces = new GameObject("PuzzleBlocks"); pieces.transform.SetParent(root.transform, false);
        AddPieces(pieces.transform, blockMesh, red, blue, yellow);

        PrefabUtility.SaveAsPrefabAsset(root, PrefabPath);
        Object.DestroyImmediate(root);
        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
        return AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath);
    }
}
