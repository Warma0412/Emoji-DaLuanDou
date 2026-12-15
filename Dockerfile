FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html style.css placement.css /usr/share/nginx/emoji-daluandou/
COPY js/ /usr/share/nginx/emoji-daluandou/js/
COPY assets/ /usr/share/nginx/emoji-daluandou/assets/

EXPOSE 80
