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
    static readonly Vector2Int[] Cells = {
        new Vector2Int(-1,-1), new Vector2Int(0,-1), new Vector2Int(1,-1),
        new Vector2Int(-1,0), new Vector2Int(0,0), new Vector2Int(1,0),
        new Vector2Int(-1,1), new Vector2Int(0,1), new Vector2Int(1,1),
        new Vector2Int(0,2), new Vector2Int(0,-2)
    };

    static void EnsureFolders()
    {
        foreach (var p in new[] { "Assets/Art", Root, Materials, Models, "Assets/Prefabs", Prefabs })
            if (!AssetDatabase.IsValidFolder(p)) {
                var parent = Path.GetDirectoryName(p).Replace('\\', '/');
                AssetDatabase.CreateFolder(parent, Path.GetFileName(p));
            }
    }
    static Material Mat(string name, Color color, float smooth = 0.22f)
    {
        string path = Materials + "/" + name + ".mat";
        var shader = Shader.Find("Universal Render Pipeline/Lit");
        if (shader == null) shader = Shader.Find("Standard");
        if (shader == null) shader = Shader.Find("Unlit/Color");
        var m = AssetDatabase.LoadAssetAtPath<Material>(path);
        if (m == null) { m = new Material(shader); AssetDatabase.CreateAsset(m, path); }
        m.shader = shader; m.color = color;
        if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", smooth);
        if (m.HasProperty("_Metallic")) m.SetFloat("_Metallic", 0.04f);
        EditorUtility.SetDirty(m); return m;
    }
    static Mesh RoundedMesh() => RoundedBoxMesh("RoundedCube", Models + "/RoundedCube.asset", .12f);
    static Mesh RoundedWallMesh() => RoundedBoxMesh("RoundedWall", Models + "/RoundedWall.asset", .20f);
    static Mesh RoundedBoxMesh(string meshName,string path,float radius)
    {
        var mesh = AssetDatabase.LoadAssetAtPath<Mesh>(path);
        if (mesh == null) mesh = new Mesh { name = meshName }; else mesh.Clear();
        const int steps = 12;
        Vector3 half = Vector3.one * 0.5f;
        Vector3[] normals = { Vector3.right, Vector3.left, Vector3.up, Vector3.down, Vector3.forward, Vector3.back };
        Vector3[] us = { Vector3.back, Vector3.forward, Vector3.right, Vector3.right, Vector3.right, Vector3.left };
        Vector3[] vs = { Vector3.up, Vector3.up, Vector3.back, Vector3.forward, Vector3.up, Vector3.up };
        var verts = new List<Vector3>(); var tris = new List<int>();
        for (int f=0; f<6; f++) {
            int start=verts.Count;
            for(int y=0;y<=steps;y++) for(int x=0;x<=steps;x++) {
                float a=-.5f+x/(float)steps, b=-.5f+y/(float)steps;
                Vector3 p=normals[f]*.5f+us[f]*a+vs[f]*b;
                Vector3 inner=new Vector3(Mathf.Clamp(p.x,-.5f+radius,.5f-radius),Mathf.Clamp(p.y,-.5f+radius,.5f-radius),Mathf.Clamp(p.z,-.5f+radius,.5f-radius));
                Vector3 d=p-inner; verts.Add(inner+d.normalized*radius);
            }
            for(int y=0;y<steps;y++) for(int x=0;x<steps;x++) {
                int i=start+y*(steps+1)+x;
                tris.Add(i);tris.Add(i+1);tris.Add(i+steps+1);
                tris.Add(i+1);tris.Add(i+steps+2);tris.Add(i+steps+1);
            }
        }
        mesh.name=meshName; mesh.SetVertices(verts); mesh.SetTriangles(tris,0); mesh.RecalculateNormals(); mesh.RecalculateBounds();
        if (AssetDatabase.GetAssetPath(mesh)=="") AssetDatabase.CreateAsset(mesh,path); else EditorUtility.SetDirty(mesh);
        return mesh;
    }
    static Mesh RoundedCornerMesh()
    {
        const string path = Models + "/RoundedOuterCorner.asset";
        var mesh = AssetDatabase.LoadAssetAtPath<Mesh>(path);
        if (mesh == null) mesh = new Mesh { name = "RoundedOuterCorner" }; else mesh.Clear();
        const int steps=16;
        const float radius=.34f;
        const float halfHeight=.32f;
        var vertices=new List<Vector3>();
        var triangles=new List<int>();
        // Solid quarter-round cap: a filled top and bottom with a curved outside wall.
        vertices.Add(new Vector3(0f,-halfHeight,0f));
        vertices.Add(new Vector3(0f, halfHeight,0f));
        int bottomStart=vertices.Count;
        for(int i=0;i<=steps;i++) {
            float a=(Mathf.PI*.5f)*i/steps;
            vertices.Add(new Vector3(Mathf.Cos(a)*radius,-halfHeight,Mathf.Sin(a)*radius));
        }
        int topStart=vertices.Count;
        for(int i=0;i<=steps;i++) {
            float a=(Mathf.PI*.5f)*i/steps;
            vertices.Add(new Vector3(Mathf.Cos(a)*radius,halfHeight,Mathf.Sin(a)*radius));
        }
        for(int i=0;i<steps;i++) {
            triangles.Add(0); triangles.Add(bottomStart+i+1); triangles.Add(bottomStart+i);
            triangles.Add(1); triangles.Add(topStart+i); triangles.Add(topStart+i+1);
            triangles.Add(bottomStart+i); triangles.Add(bottomStart+i+1); triangles.Add(topStart+i);
            triangles.Add(bottomStart+i+1); triangles.Add(topStart+i+1); triangles.Add(topStart+i);
        }
        // Two flat radial side faces close the solid cap.
        int bottomA=bottomStart, bottomB=bottomStart+steps;
        int topA=topStart, topB=topStart+steps;
        triangles.Add(0); triangles.Add(1); triangles.Add(topA);
        triangles.Add(0); triangles.Add(topA); triangles.Add(bottomA);
        triangles.Add(0); triangles.Add(bottomB); triangles.Add(topB);
        triangles.Add(0); triangles.Add(topB); triangles.Add(1);
        mesh.name="RoundedOuterCorner";
        mesh.SetVertices(vertices); mesh.SetTriangles(triangles,0);
        mesh.RecalculateNormals(); mesh.RecalculateBounds();
        if(AssetDatabase.GetAssetPath(mesh)=="") AssetDatabase.CreateAsset(mesh,path); else EditorUtility.SetDirty(mesh);
        return mesh;
    }
    static GameObject Block(Transform parent,string name,Mesh mesh,Material mat,Vector3 pos,Vector3 scale,bool collider=false)
    {
        var go=new GameObject(name); go.transform.SetParent(parent,false); go.transform.localPosition=pos; go.transform.localScale=scale;
        go.AddComponent<MeshFilter>().sharedMesh=mesh; go.AddComponent<MeshRenderer>().sharedMaterial=mat;
        if(collider) go.AddComponent<BoxCollider>(); return go;
    }
    static string Key(char side,int x,int z)=>side+"_"+x+"_"+z;

    public static GameObject BuildOrUpdatePrefab()
    {
        EnsureFolders(); var mesh=RoundedMesh(); var wallMesh=RoundedWallMesh();
        var tile=Mat("Tile_Slate",new Color(.72f,.77f,.84f),.24f);
        var baseMat=Mat("Base_DeepSlate",new Color(.30f,.36f,.46f),.18f);
        var wall=Mat("Wall_DeepBlue",new Color(.27f,.33f,.43f),.22f);
        var red=Mat("Block_Red",new Color(.91f,.22f,.25f));
        var yellow=Mat("Block_Yellow",new Color(1f,.68f,.12f));
        var cyan=Mat("Block_Cyan",new Color(.12f,.68f,.82f));
        var root=new GameObject("PuzzleBoard");
        var baseRoot=new GameObject("BaseStructure"); baseRoot.transform.SetParent(root.transform,false);
        Block(baseRoot.transform,"MainBase",mesh,baseMat,new Vector3(0,.05f,0),new Vector3(3.84f,.34f,3.84f));
        Block(baseRoot.transform,"NorthNeckBase",mesh,baseMat,new Vector3(0,.05f,2),new Vector3(1.84f,.34f,1.84f));
        Block(baseRoot.transform,"SouthNeckBase",mesh,baseMat,new Vector3(0,.05f,-2),new Vector3(1.84f,.34f,1.84f));

        var cellRoot=new GameObject("FixedGridTiles"); cellRoot.transform.SetParent(root.transform,false);
        var occupied=new HashSet<Vector2Int>(Cells);
        foreach(var c in Cells) Block(cellRoot.transform,"Tile_"+c.x+"_"+c.y,mesh,tile,new Vector3(c.x,.29f,c.y),new Vector3(.94f,.14f,.94f));

        // Three fixed, color-coded exits: west/red, east/yellow, north/cyan.
        var doorRoot=new GameObject("ColorDoors"); doorRoot.transform.SetParent(root.transform,false);
        var doorMap=new Dictionary<string,Material> {
            {Key('W',-1,0),red},{Key('E',1,-1),yellow},{Key('N',0,2),cyan}
        };
        var walls=new GameObject("PerimeterWalls"); walls.transform.SetParent(root.transform,false);
        const float t=.34f,h=.64f,y=.54f;
        foreach(var c in Cells) {
            AddEdge('N',c.x,c.y,c.x,c.y+.5f,1,0);
            AddEdge('S',c.x,c.y,c.x,c.y-.5f,1,0);
            AddEdge('W',c.x,c.y,c.x-.5f,c.y,0,1);
            AddEdge('E',c.x,c.y,c.x+.5f,c.y,0,1);
        }
        void AddEdge(char side,int x,int z,float cx,float cz,float lx,float lz) {
            Vector2Int n=side=='N'?new Vector2Int(x,z+1):side=='S'?new Vector2Int(x,z-1):side=='W'?new Vector2Int(x-1,z):new Vector2Int(x+1,z);
            if(occupied.Contains(n)) return;
            string k=Key(side,x,z);
            float edgeCx=cx, edgeCz=cz;
            if(doorMap.ContainsKey(k)) {
                Material dm=doorMap[k];
                Block(doorRoot.transform,"Door_"+k,mesh,dm,new Vector3(cx+(side=='W'?-.09f:side=='E'?.09f:0),.43f,cz+(side=='N'?.09f:side=='S'?-.09f:0)),new Vector3(lx>0?1:t,.48f,lz>0?1:t));
            } else {
                if(side=='N') cz+=t*.5f; if(side=='S') cz-=t*.5f; if(side=='W') cx-=t*.5f; if(side=='E') cx+=t*.5f;
                Block(walls.transform,"Wall_"+k,wallMesh,wall,new Vector3(cx,y,cz),new Vector3(lx>0?1:t,h,lz>0?1:t));
            }
        }

        var corners=new GameObject("RoundedOuterCorners"); corners.transform.SetParent(root.transform,false);
        // The corner is a solid, quarter-round cap (not a flat fan or a cube).
        // It is generated only at convex vertices; concave vertices stay completely open.
        var cornerMesh=RoundedCornerMesh();
        var testedVertices=new HashSet<Vector2Int>();
        foreach(var c in Cells) {
            testedVertices.Add(new Vector2Int(c.x*2-1,c.y*2-1));
            testedVertices.Add(new Vector2Int(c.x*2+1,c.y*2-1));
            testedVertices.Add(new Vector2Int(c.x*2-1,c.y*2+1));
            testedVertices.Add(new Vector2Int(c.x*2+1,c.y*2+1));
        }
        foreach(var v in testedVertices) {
            Vector2Int[] around = {
                new Vector2Int((v.x-1)/2,(v.y-1)/2),
                new Vector2Int((v.x+1)/2,(v.y-1)/2),
                new Vector2Int((v.x-1)/2,(v.y+1)/2),
                new Vector2Int((v.x+1)/2,(v.y+1)/2)
            };
            Vector2Int occupiedCell=new Vector2Int();
            int count=0;
            foreach(var cell in around) if(occupied.Contains(cell)) { occupiedCell=cell; count++; }
            if(count!=1) continue;
            // Orient the quarter-round cap into the empty/outside quadrant.
            float sx = v.x*.5f > occupiedCell.x ? 1f : -1f;
            float sz = v.y*.5f > occupiedCell.y ? 1f : -1f;
            var cap=new GameObject("OuterCorner_"+v.x+"_"+v.y);
            cap.transform.SetParent(corners.transform,false);
            cap.transform.localPosition=new Vector3(v.x*.5f,.54f,v.y*.5f);
            cap.transform.localRotation=Quaternion.identity;
            cap.transform.localScale=new Vector3(sx,1f,sz);
            cap.AddComponent<MeshFilter>().sharedMesh=cornerMesh;
            cap.AddComponent<MeshRenderer>().sharedMaterial=wall;
        }

        var pieces=new GameObject("FixedColorBlocks"); pieces.transform.SetParent(root.transform,false);
        AddPiece("Red_Domino_Middle",red,"Red",-1,0,2,1);
        AddPiece("Yellow_Domino_Bottom",yellow,"Yellow",-1,-1,2,1);
        AddPiece("Cyan_Domino_North",cyan,"Cyan",0,1,1,2);
        AddPiece("Red_Single_Right",red,"Red",1,0,1,1);
        AddPiece("Yellow_Single_East",yellow,"Yellow",1,-1,1,1);
        AddPiece("Cyan_Single_Left",cyan,"Cyan",-1,1,1,1);
        AddPiece("Red_Single_South",red,"Red",0,-2,1,1);
        // The northeast corner cell (1,1) remains the one sliding space.
        void AddPiece(string name,Material mat,string color,int gx,int gz,int w,int d) {
            var go=Block(pieces.transform,name,mesh,mat,new Vector3(gx+(w-1)*.5f,.48f,gz+(d-1)*.5f),new Vector3(w==1?.82f:1.88f,.38f,d==1?.82f:1.88f),true);
            var data=go.AddComponent<PuzzleBlock>(); data.colorId=color; data.gridX=gx; data.gridZ=gz; data.width=w; data.height=d;
        }

        PrefabUtility.SaveAsPrefabAsset(root,PrefabPath); Object.DestroyImmediate(root);
        AssetDatabase.SaveAssets(); AssetDatabase.Refresh();
        return AssetDatabase.LoadAssetAtPath<GameObject>(PrefabPath);
    }
}