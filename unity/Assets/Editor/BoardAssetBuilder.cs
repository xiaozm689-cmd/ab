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
        return go;
    }

    public static GameObject BuildOrUpdatePrefab()
    {
        EnsureFolders();
        var tileMesh = RoundedBoxMesh("GridTile", Models + "/GridTile.asset", 0.045f);
        var baseMesh = RoundedBoxMesh("GridBacking", Models + "/GridBacking.asset", 0.035f);
        var tileMaterial = Mat("Grid_MidGray", new Color(0.48f, 0.50f, 0.53f), 0.16f);
        var gapMaterial = Mat("Grid_Gap_GrayWhite", new Color(0.82f, 0.83f, 0.84f), 0.12f);

        var root = new GameObject("PuzzleBoard");
        var baseRoot = new GameObject("GridBacking"); baseRoot.transform.SetParent(root.transform, false);
        AddBlock(baseRoot.transform, "GrayWhite_Gap_Base", baseMesh, gapMaterial,
            new Vector3(0f, 0.05f, 0f), new Vector3(6f, 0.34f, 8f));

        var tiles = new GameObject("GridTiles_6x8"); tiles.transform.SetParent(root.transform, false);
        for (int z = 0; z < 8; z++) {
            for (int x = 0; x < 6; x++) {
                AddBlock(tiles.transform, "Tile_" + (x + 1) + "_" + (z + 1), tileMesh, tileMaterial,
                    new Vector3(x - 2.5f, 0.29f, z - 3.5f), new Vector3(0.94f, 0.14f, 0.94f));
            }
        }

        PrefabUtility.SaveAsPrefabAsset(root, PrefabPath);
        Object.DestroyImmediate(root);
        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
        return AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath);
    }
}
