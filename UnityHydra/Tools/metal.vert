#version 330
in vec3 vertexPosition;
in vec3 vertexNormal;
in vec4 vertexColor;
uniform mat4 mvp;
uniform mat4 matModel;
out vec4 paint;
out vec3 world, normal, local;
void main(){
 world=(matModel*vec4(vertexPosition,1)).xyz;
 local=vertexPosition;
 normal=normalize(mat3(matModel)*vertexNormal);
 paint=vertexColor;
 gl_Position=mvp*vec4(vertexPosition,1);
}
