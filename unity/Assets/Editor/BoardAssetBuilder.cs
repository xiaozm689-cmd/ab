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

    static void AddBlock(Transform parent, string name, Mesh mesh, Material mat, Vector3 pos, Vector3 scale)
    {
        var go = new GameObject(name);
        go.transform.SetParent(parent, false);
        go.transform.localPosition = pos;
        go.transform.localScale = scale;
        go.AddComponent<MeshFilter>().sharedMesh = mesh;
        go.AddComponent<MeshRenderer>().sharedMaterial = mat;
    }

    public static GameObject BuildOrUpdatePrefab()
    {
        EnsureFolders();
        var mesh = MakeRoundedCubeMesh();
        var tile = MakeMaterial("Tile_Slate", new Color(0.43f, 0.49f, 0.60f), 0.14f);
        var baseMat = MakeMaterial("Base_DeepSlate", new Color(0.12f, 0.16f, 0.25f), 0.30f);
        var wallMat = MakeMaterial("Wall_DeepBlue", new Color(0.075f, 0.105f, 0.19f), 0.32f);
        var exitMat = MakeMaterial("Exit_IceBlue", new Color(0.30f, 0.76f, 0.88f, 0.72f), 0.18f);
        if (exitMat.HasProperty("_Surface"))
        {
            exitMat.SetFloat("_Surface", 1f);
            exitMat.SetFloat("_Blend", 0f);
            exitMat.SetFloat("_AlphaClip", 0f);
            exitMat.SetFloat("_ZWrite", 0f);
            exitMat.EnableKeyword("_SURFACE_TYPE_TRANSPARENT");
            exitMat.renderQueue = (int)UnityEngine.Rendering.RenderQueue.Transparent;
        }
        if (exitMat.shader.name == "Standard")
        {
            exitMat.SetFloat("_Mode", 3f);
            exitMat.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha);
            exitMat.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.OneMinusSrcAlpha);
            exitMat.SetInt("_ZWrite", 0);
            exitMat.DisableKeyword("_ALPHATEST_ON");
            exitMat.EnableKeyword("_ALPHABLEND_ON");
            exitMat.DisableKeyword("_ALPHAPREMULTIPLY_ON");
            exitMat.renderQueue = (int)UnityEngine.Rendering.RenderQueue.Transparent;
        }

        var root = new GameObject("PuzzleBoard");
        var baseRoot = new GameObject("BaseStructure"); baseRoot.transform.SetParent(root.transform, false);
        AddBlock(baseRoot.transform, "MainBase", mesh, baseMat, new Vector3(0, 0.05f, 0), new Vector3(6.25f, 0.28f, 6.25f));
        AddBlock(baseRoot.transform, "NorthNeckBase", mesh, baseMat, new Vector3(0, 0.05f, 4f), new Vector3(2.25f, 0.28f, 2.25f));
        AddBlock(baseRoot.transform, "SouthNeckBase", mesh, baseMat, new Vector3(0, 0.05f, -4f), new Vector3(2.25f, 0.28f, 2.25f));

        var cells = new GameObject("EmptyCells"); cells.transform.SetParent(root.transform, false);
        for (int z = -3; z <= 2; z++)
            for (int x = -3; x <= 2; x++)
                AddBlock(cells.transform, "Cell_" + (z + 3) + "_" + (x + 4), mesh, tile,
                    new Vector3(x + 0.5f, 0.245f, z + 0.5f), new Vector3(0.985f, 0.16f, 0.985f));
        for (int z = 3; z <= 4; z++)
            for (int x = -1; x <= 0; x++)
                AddBlock(cells.transform, "NorthCell_" + z + "_" + x, mesh, tile,
                    new Vector3(x + 0.5f, 0.245f, z + 0.5f), new Vector3(0.96f, 0.16f, 0.96f));
        for (int z = -4; z <= -3; z++)
            for (int x = -1; x <= 0; x++)
                AddBlock(cells.transform, "SouthCell_" + z + "_" + x, mesh, tile,
                    new Vector3(x + 0.5f, 0.245f, z + 0.5f), new Vector3(0.96f, 0.16f, 0.96f));

        var walls = new GameObject("PerimeterWalls"); walls.transform.SetParent(root.transform, false);
        float y = 0.48f;
        AddBlock(walls.transform, "NorthWestRail", mesh, wallMat, new Vector3(-1.16f,y,3.55f), new Vector3(0.48f,0.68f,2.45f));
        AddBlock(walls.transform, "NorthEastRail", mesh, wallMat, new Vector3(1.16f,y,3.55f), new Vector3(0.48f,0.68f,2.45f));
        AddBlock(walls.transform, "NorthExit", mesh, exitMat, new Vector3(0,y,5.08f), new Vector3(2.08f,0.48f,0.42f));
        AddBlock(walls.transform, "WestShoulder", mesh, wallMat, new Vector3(-2.08f,y,2.45f), new Vector3(2.25f,0.68f,0.5f));
        AddBlock(walls.transform, "EastShoulder", mesh, wallMat, new Vector3(2.08f,y,2.45f), new Vector3(2.25f,0.68f,0.5f));

        foreach (float x in new[] {-3.08f, 3.08f})
        {
            string side = x < 0 ? "West" : "East";
            AddBlock(walls.transform, side+"UpperRail", mesh, wallMat, new Vector3(x,y,1.35f), new Vector3(0.48f,0.68f,1.55f));
            AddBlock(walls.transform, side+"UpperExit", mesh, exitMat, new Vector3(x,y,-0.05f), new Vector3(0.42f,0.48f,1.15f));
            AddBlock(walls.transform, side+"MiddleRail", mesh, wallMat, new Vector3(x,y,-1.05f), new Vector3(0.48f,0.68f,0.95f));
            AddBlock(walls.transform, side+"LowerExit", mesh, exitMat, new Vector3(x,y,-2.05f), new Vector3(0.42f,0.48f,1.05f));
            AddBlock(walls.transform, side+"LowerCorner", mesh, wallMat, new Vector3(x,y,-2.78f), new Vector3(0.55f,0.68f,0.55f));
        }
        AddBlock(walls.transform, "SouthWestCorner", mesh, wallMat, new Vector3(-2.78f,y,-3.08f), new Vector3(0.55f,0.68f,0.55f));
        AddBlock(walls.transform, "SouthWestExit", mesh, exitMat, new Vector3(-1.55f,y,-3.08f), new Vector3(1.9f,0.48f,0.42f));
        AddBlock(walls.transform, "SouthEastWall", mesh, wallMat, new Vector3(2.05f,y,-3.08f), new Vector3(2.0f,0.68f,0.55f));
        AddBlock(walls.transform, "SouthNeckWestRail", mesh, wallMat, new Vector3(-1.18f,y,-4.0f), new Vector3(0.48f,0.68f,1.8f));
        AddBlock(walls.transform, "SouthNeckEastRail", mesh, wallMat, new Vector3(1.18f,y,-4.0f), new Vector3(0.48f,0.68f,1.8f));
        AddBlock(walls.transform, "SouthExit", mesh, exitMat, new Vector3(0,y,-5.08f), new Vector3(2.08f,0.48f,0.42f));

        PrefabUtility.SaveAsPrefabAsset(root, PrefabPath);
        Object.DestroyImmediate(root);
        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
        return AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath);
    }
}