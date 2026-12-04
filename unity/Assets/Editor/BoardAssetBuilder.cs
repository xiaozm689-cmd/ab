using UnityEditor;
using UnityEngine;
using System.IO;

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
            if (!AssetDatabase.IsValidFolder(p))
            {
                var parent = Path.GetDirectoryName(p).Replace('\\', '/');
                AssetDatabase.CreateFolder(parent, Path.GetFileName(p));
            }
    }

    static Material MakeMaterial(string name, Color color, float smoothness, bool emission = false)
    {
        string path = Materials + "/" + name + ".mat";
        var shader = Shader.Find("Universal Render Pipeline/Lit");
        if (shader == null) shader = Shader.Find("Standard");
        if (shader == null) shader = Shader.Find("Unlit/Color");
        var mat = AssetDatabase.LoadAssetAtPath<Material>(path);
        if (mat == null) { mat = new Material(shader); AssetDatabase.CreateAsset(mat, path); }
        mat.shader = shader;
        mat.color = color;
        if (mat.HasProperty("_Smoothness")) mat.SetFloat("_Smoothness", smoothness);
        if (mat.HasProperty("_Metallic")) mat.SetFloat("_Metallic", 0.08f);
        if (emission && mat.HasProperty("_EmissionColor"))
        {
            mat.EnableKeyword("_EMISSION");
            mat.SetColor("_EmissionColor", color * 0.7f);
        }
        EditorUtility.SetDirty(mat);
        return mat;
    }

    static Mesh MakeRoundedCubeMesh()
    {
        const string path = Models + "/RoundedCube.asset";
        var mesh = AssetDatabase.LoadAssetAtPath<Mesh>(path);
        if (mesh == null) mesh = new Mesh { name = "RoundedCube" };
        else mesh.Clear();
        const int steps = 5;
        const float radius = 0.085f;
        Vector3 half = Vector3.one * 0.5f;
        Vector3[] normals = { Vector3.right, Vector3.left, Vector3.up, Vector3.down, Vector3.forward, Vector3.back };
        Vector3[] us = { Vector3.back, Vector3.forward, Vector3.right, Vector3.right, Vector3.right, Vector3.left };
        Vector3[] vs = { Vector3.up, Vector3.up, Vector3.back, Vector3.forward, Vector3.up, Vector3.up };
        var verts = new System.Collections.Generic.List<Vector3>();
        var tris = new System.Collections.Generic.List<int>();
        for (int f = 0; f < 6; f++)
        {
            int start = verts.Count;
            for (int y = 0; y <= steps; y++)
                for (int x = 0; x <= steps; x++)
                {
                    float a = -0.5f + x / (float)steps;
                    float b = -0.5f + y / (float)steps;
                    Vector3 p = normals[f] * 0.5f + us[f] * a + vs[f] * b;
                    Vector3 inner = new Vector3(
                        Mathf.Clamp(p.x, -half.x + radius, half.x - radius),
                        Mathf.Clamp(p.y, -half.y + radius, half.y - radius),
                        Mathf.Clamp(p.z, -half.z + radius, half.z - radius));
                    Vector3 d = p - inner;
                    verts.Add(inner + d.normalized * radius);
                }
            for (int y = 0; y < steps; y++)
                for (int x = 0; x < steps; x++)
                {
                    int i = start + y * (steps + 1) + x;
                    tris.Add(i); tris.Add(i + 1); tris.Add(i + steps + 1);
                    tris.Add(i + 1); tris.Add(i + steps + 2); tris.Add(i + steps + 1);
                }
        }
        mesh.name = "RoundedCube";
        mesh.SetVertices(verts); mesh.SetTriangles(tris, 0); mesh.RecalculateNormals(); mesh.RecalculateBounds();
        if (AssetDatabase.GetAssetPath(mesh) == "") AssetDatabase.CreateAsset(mesh, path);
        else EditorUtility.SetDirty(mesh);
        return mesh;
    }

    static void AddBlock(Transform parent, string name, Mesh mesh, Material mat, Vector3 pos, Vector3 scale, bool collider = false)
    {
        var go = new GameObject(name);
        go.transform.SetParent(parent, false);
        go.transform.localPosition = pos;
        go.transform.localScale = scale;
        go.AddComponent<MeshFilter>().sharedMesh = mesh;
        go.AddComponent<MeshRenderer>().sharedMaterial = mat;
        if (collider) go.AddComponent<BoxCollider>();
    }

    static string EdgeKey(char side, int x, int z) => side + "_" + x + "_" + z;

    public static GameObject BuildOrUpdatePrefab()
    {
        EnsureFolders();
        var mesh = MakeRoundedCubeMesh();
        var tile = MakeMaterial("Tile_Slate", new Color(0.43f, 0.49f, 0.60f), 0.14f);
        var baseMat = MakeMaterial("Base_DeepSlate", new Color(0.12f, 0.16f, 0.25f), 0.30f);
        var wallMat = MakeMaterial("Wall_DeepBlue", new Color(0.075f, 0.105f, 0.19f), 0.32f);
        var doorMat = MakeMaterial("Door_White", new Color(0.91f, 0.95f, 0.99f), 0.2f);

        var root = new GameObject("PuzzleBoard");
        var baseRoot = new GameObject("BaseStructure"); baseRoot.transform.SetParent(root.transform, false);
        AddBlock(baseRoot.transform, "MainBase", mesh, baseMat, new Vector3(0, 0.05f, 0), new Vector3(6.25f, 0.28f, 6.25f));
        AddBlock(baseRoot.transform, "NorthNeckBase", mesh, baseMat, new Vector3(0, 0.05f, 4f), new Vector3(2.25f, 0.28f, 2.25f));
        AddBlock(baseRoot.transform, "SouthNeckBase", mesh, baseMat, new Vector3(0, 0.05f, -4f), new Vector3(2.25f, 0.28f, 2.25f));

        var cells = new GameObject("EmptyCells"); cells.transform.SetParent(root.transform, false);
        var occupied = new System.Collections.Generic.HashSet<Vector2Int>();
        for (int z = -3; z <= 2; z++)
            for (int x = -3; x <= 2; x++) occupied.Add(new Vector2Int(x, z));
        for (int z = 3; z <= 4; z++)
            for (int x = -1; x <= 0; x++) occupied.Add(new Vector2Int(x, z));
        for (int z = -4; z <= -3; z++)
            for (int x = -1; x <= 0; x++) occupied.Add(new Vector2Int(x, z));

        foreach (var cell in occupied)
            AddBlock(cells.transform, "Cell_" + cell.x + "_" + cell.y, mesh, tile,
                new Vector3(cell.x + 0.5f, 0.245f, cell.y + 0.5f), new Vector3(0.94f, 0.16f, 0.94f));

        // Door locations are represented as grid-edge segments, never as occupied cells.
        var doorEdges = new System.Collections.Generic.HashSet<string>();
        doorEdges.Add(EdgeKey('N', -1, 4)); doorEdges.Add(EdgeKey('N', 0, 4));
        doorEdges.Add(EdgeKey('S', -1, -4)); doorEdges.Add(EdgeKey('S', 0, -4));
        doorEdges.Add(EdgeKey('W', -3, -1)); doorEdges.Add(EdgeKey('W', -3, -3));
        doorEdges.Add(EdgeKey('E', 2, -1)); doorEdges.Add(EdgeKey('E', 2, -3));

        var walls = new GameObject("BoundaryWalls"); walls.transform.SetParent(root.transform, false);
        var doors = new GameObject("Doors"); doors.transform.SetParent(root.transform, false);
        const float thickness = 0.18f;
        const float height = 0.68f;
        const float wallY = 0.50f;

        foreach (var cell in occupied)
        {
            int x = cell.x, z = cell.y;
            // Each exposed edge is built once. Wall thickness is pushed outward,
            // so its inner face is flush with the playable grid boundary.
            AddEdge('N', x, z, x + 0.5f, z + 1f, 1f, 0f);
            AddEdge('S', x, z, x + 0.5f, z, 1f, 0f);
            AddEdge('W', x, z, x, z + 0.5f, 0f, 1f);
            AddEdge('E', x, z, x + 1f, z + 0.5f, 0f, 1f);
        }

        void AddEdge(char side, int x, int z, float cx, float cz, float lengthX, float lengthZ)
        {
            Vector2Int neighbor = side == 'N' ? new Vector2Int(x, z + 1) :
                                  side == 'S' ? new Vector2Int(x, z - 1) :
                                  side == 'W' ? new Vector2Int(x - 1, z) : new Vector2Int(x + 1, z);
            if (occupied.Contains(neighbor)) return;
            string key = EdgeKey(side, x, z);
            bool isDoor = doorEdges.Contains(key);
            float sx = lengthX > 0 ? 1f : thickness;
            float sz = lengthZ > 0 ? 1f : thickness;
            // For each side, move the rail outward by half its thickness.
            if (side == 'N') cz += thickness * 0.5f;
            if (side == 'S') cz -= thickness * 0.5f;
            if (side == 'W') cx -= thickness * 0.5f;
            if (side == 'E') cx += thickness * 0.5f;
            AddBlock(isDoor ? doors.transform : walls.transform,
                (isDoor ? "Door_" : "Rail_") + key, mesh, isDoor ? doorMat : wallMat,
                new Vector3(cx, wallY, cz),
                new Vector3(sx, isDoor ? 0.52f : height, sz), isDoor);
        }

        PrefabUtility.SaveAsPrefabAsset(root, PrefabPath);
        Object.DestroyImmediate(root);
        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
        return AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath);
    }
}