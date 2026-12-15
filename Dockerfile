FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html style.css placement.css /usr/share/nginx/dango/
COPY js/ /usr/share/nginx/dango/js/
COPY assets/ /usr/share/nginx/dango/assets/

EXPOSE 80
